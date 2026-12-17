import React, { useState } from 'react';
import {
  getChampionIconUrl,
  getItemIconUrl,
  getRuneIconUrl,
  getSummonerSpellIconUrl,
  getSummonerSpellMeta,
  getTrinketName,
  KNOWN_TRINKET_IDS,
  useDDragonVersion,
  useRuneMap,
} from '../lib/ddragon';

interface ChampionIconProps {
  champion: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ChampionIconProps['size']>, string> = {
  xs: 'w-5 h-5 text-[9px]',
  sm: 'w-7 h-7 text-[10px]',
  md: 'w-9 h-9 text-xs',
  lg: 'w-11 h-11 text-sm',
};

export const ChampionIcon: React.FC<ChampionIconProps> = ({
  champion,
  size = 'sm',
  className = '',
}) => {
  const version = useDDragonVersion();
  const [failed, setFailed] = useState(false);
  const sizeCls = SIZE_CLASSES[size];

  if (failed || !champion || champion === 'Unknown') {
    return (
      <div
        title={champion}
        className={`${sizeCls} rounded-lg bg-slate-800 border border-slate-700 text-slate-300 font-bold flex items-center justify-center shrink-0 select-none ${className}`}
      >
        {champion.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={getChampionIconUrl(champion, version)}
      alt={champion}
      title={champion}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${sizeCls} rounded-lg object-cover border border-slate-700/80 bg-slate-900 shrink-0 ${className}`}
    />
  );
};

interface SpellAndRuneStackProps {
  summonerSpells?: [number, number];
  keystoneId?: number;
  primaryRuneStyle?: number;
  subRuneStyle?: number;
  size?: 'sm' | 'md';
}

export const SpellAndRuneStack: React.FC<SpellAndRuneStackProps> = ({
  summonerSpells,
  keystoneId,
  primaryRuneStyle,
  subRuneStyle,
  size = 'sm',
}) => {
  const version = useDDragonVersion();
  const runeMap = useRuneMap();

  const boxCls = size === 'md' ? 'w-5 h-5' : 'w-[17px] h-[17px]';
  const spell1 = summonerSpells?.[0];
  const spell2 = summonerSpells?.[1];

  const primaryId = keystoneId || primaryRuneStyle;
  const primaryRune = primaryId ? runeMap[primaryId] : undefined;
  const subRune = subRuneStyle ? runeMap[subRuneStyle] : undefined;

  return (
    <div className="flex items-center gap-0.5 shrink-0">
      {/* Summoner Spells (D / F) */}
      <div className="flex flex-col gap-0.5">
        <SummonerSpellIcon spellId={spell1} version={version} className={boxCls} />
        <SummonerSpellIcon spellId={spell2} version={version} className={boxCls} />
      </div>
      {/* Keystone + Sub Rune */}
      <div className="flex flex-col gap-0.5">
        <RuneIcon
          meta={primaryRune}
          fallbackLabel="핵심 룬 정보 없음"
          className={boxCls}
          isKeystone
        />
        <RuneIcon
          meta={subRune}
          fallbackLabel="보조 룬 정보 없음"
          className={boxCls}
        />
      </div>
    </div>
  );
};

const SummonerSpellIcon: React.FC<{
  spellId?: number;
  version: string;
  className: string;
}> = ({ spellId, version, className }) => {
  const [failed, setFailed] = useState(false);
  const meta = getSummonerSpellMeta(spellId);
  const url = spellId ? getSummonerSpellIconUrl(spellId, version) : null;

  if (!url || !meta || failed) {
    return (
      <div
        title={meta ? meta.name : '리플레이 메타데이터에 스펠 정보 없음'}
        className={`${className} rounded bg-slate-900/80 border border-slate-800/90 text-[8px] text-slate-600 flex items-center justify-center shrink-0 select-none`}
      >
        -
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={meta.name}
      title={`스펠: ${meta.name}`}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${className} rounded border border-slate-700/80 bg-slate-950 object-cover shrink-0`}
    />
  );
};

const RuneIcon: React.FC<{
  meta?: { name: string; icon: string };
  fallbackLabel: string;
  className: string;
  isKeystone?: boolean;
}> = ({ meta, fallbackLabel, className, isKeystone = false }) => {
  const [failed, setFailed] = useState(false);

  if (!meta || failed) {
    return (
      <div
        title={fallbackLabel}
        className={`${className} rounded-full bg-slate-900/80 border border-slate-800/90 text-[8px] text-slate-600 flex items-center justify-center shrink-0 select-none`}
      >
        -
      </div>
    );
  }

  return (
    <img
      src={getRuneIconUrl(meta.icon)}
      alt={meta.name}
      title={`${isKeystone ? '핵심 룬' : '보조 룬'}: ${meta.name}`}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`${className} rounded-full border ${
        isKeystone
          ? 'border-amber-500/40 bg-slate-950 p-[1px]'
          : 'border-slate-700/80 bg-slate-900/90 p-[2px]'
      } object-contain shrink-0`}
    />
  );
};

interface ItemIconRowProps {
  items: number[];
  trinket?: number;
}

/**
 * 일반 아이템 6칸(빈 슬롯 포함 고정 폭) + 장신구/와드 1칸을 항상 일정한 폭으로 렌더링한다.
 */
export const ItemIconRow: React.FC<ItemIconRowProps> = ({ items, trinket }) => {
  const version = useDDragonVersion();

  // 이전 저장 데이터(trinket 필드 분리 전) 호환: items 안에 장신구 ID가 섞여 있으면 자동 분리
  let resolvedTrinket = trinket;
  let normalItems = items.filter((id) => id > 0);
  if (resolvedTrinket === undefined) {
    const trinketIdx = normalItems.findIndex((id) => KNOWN_TRINKET_IDS.has(id));
    if (trinketIdx !== -1) {
      resolvedTrinket = normalItems[trinketIdx];
      normalItems = normalItems.filter((_, i) => i !== trinketIdx);
    }
  }

  const slots = Array.from({ length: 6 }, (_, idx) => normalItems[idx] ?? 0);
  const wardId = resolvedTrinket && resolvedTrinket > 0 ? resolvedTrinket : 0;

  return (
    <div className="flex items-center gap-0.5 shrink-0">
      {slots.map((itemId, idx) =>
        itemId > 0 ? (
          <ItemIcon key={`slot-${idx}-${itemId}`} itemId={itemId} version={version} />
        ) : (
          <div
            key={`empty-${idx}`}
            title="빈 아이템 슬롯"
            className="w-5 h-5 rounded bg-slate-900/70 border border-slate-800/80 shrink-0"
          />
        )
      )}
      <div className="w-px h-4 bg-slate-700/70 mx-0.5 shrink-0" />
      {wardId > 0 ? (
        <ItemIcon
          itemId={wardId}
          version={version}
          roundedFull
          tooltip={`와드: ${getTrinketName(wardId)}`}
        />
      ) : (
        <div
          title="와드 없음"
          className="w-5 h-5 rounded-full bg-slate-900/70 border border-slate-800/80 shrink-0"
        />
      )}
    </div>
  );
};

const ItemIcon: React.FC<{
  itemId: number;
  version: string;
  roundedFull?: boolean;
  tooltip?: string;
}> = ({ itemId, version, roundedFull = false, tooltip }) => {
  const [failed, setFailed] = useState(false);
  const radiusCls = roundedFull ? 'rounded-full border-amber-500/40' : 'rounded border-slate-700/80';

  if (failed) {
    return (
      <div
        title={tooltip ?? `Item #${itemId}`}
        className={`w-5 h-5 ${roundedFull ? 'rounded-full' : 'rounded'} bg-slate-800/80 border border-slate-700/60 shrink-0`}
      />
    );
  }

  return (
    <img
      src={getItemIconUrl(itemId, version)}
      alt={tooltip ?? `Item ${itemId}`}
      title={tooltip ?? `Item #${itemId}`}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`w-5 h-5 ${radiusCls} border bg-slate-950 object-cover shrink-0`}
    />
  );
};
