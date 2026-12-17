import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  getChampionIconUrl,
  getChampionKoreanName,
  getItemIconUrl,
  getItemTooltip,
  getRuneIconUrl,
  getStatPerkMeta,
  getSummonerSpellIconUrl,
  getSummonerSpellMeta,
  getTrinketName,
  KNOWN_TRINKET_IDS,
  useChampionNameMap,
  useDDragonVersion,
  useItemMap,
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
  const champMap = useChampionNameMap();
  const [failed, setFailed] = useState(false);
  const sizeCls = SIZE_CLASSES[size];
  const displayName = getChampionKoreanName(champion, champMap);

  if (failed || !champion || champion === 'Unknown') {
    return (
      <div
        title={displayName}
        className={`${sizeCls} rounded-lg bg-slate-800 border border-slate-700 text-slate-300 font-bold flex items-center justify-center shrink-0 select-none ${className}`}
      >
        {champion.slice(0, 2).toUpperCase()}
      </div>
    );
  }

  return (
    <img
      src={getChampionIconUrl(champion, version)}
      alt={displayName}
      title={displayName}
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
  perks?: number[];
  statPerks?: number[];
  size?: 'sm' | 'md';
}

export const SpellAndRuneStack: React.FC<SpellAndRuneStackProps> = ({
  summonerSpells,
  keystoneId,
  primaryRuneStyle,
  subRuneStyle,
  perks,
  statPerks,
  size = 'sm',
}) => {
  const version = useDDragonVersion();
  const runeMap = useRuneMap();
  const triggerRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; placeAbove: boolean } | null>(null);

  const boxCls = size === 'md' ? 'w-5 h-5' : 'w-[17px] h-[17px]';
  const spell1 = summonerSpells?.[0];
  const spell2 = summonerSpells?.[1];
  const hasSpells = Boolean((spell1 && spell1 > 0) || (spell2 && spell2 > 0));

  const primaryId = keystoneId || perks?.[0] || primaryRuneStyle;
  const primaryRune = primaryId ? runeMap[primaryId] : undefined;
  const primaryStyleMeta = primaryRuneStyle ? runeMap[primaryRuneStyle] : undefined;
  const subRune = subRuneStyle ? runeMap[subRuneStyle] : undefined;

  const primaryPerks = (perks ?? []).slice(0, 4).filter((id) => id > 0);
  const secondaryPerks = (perks ?? []).slice(4, 6).filter((id) => id > 0);
  const validStatPerks = (statPerks ?? []).filter((id) => id > 0);
  const hasAnyRune = Boolean(
    primaryRune || subRune || primaryPerks.length > 0 || secondaryPerks.length > 0
  );

  const updatePopoverPos = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popoverWidth = 264;
    const estimatedHeight = 250;
    const placeAbove =
      window.innerHeight - rect.bottom < estimatedHeight && rect.top > estimatedHeight;
    const left = Math.max(
      12,
      Math.min(window.innerWidth - popoverWidth - 12, rect.left + rect.width / 2 - popoverWidth / 2)
    );
    const top = placeAbove ? rect.top - 8 : rect.bottom + 8;
    setPos({ top, left, placeAbove });
  };

  useEffect(() => {
    if (!open) return;
    const closeOnScrollOrClick = () => setOpen(false);
    window.addEventListener('scroll', closeOnScrollOrClick, true);
    window.addEventListener('resize', closeOnScrollOrClick);
    return () => {
      window.removeEventListener('scroll', closeOnScrollOrClick, true);
      window.removeEventListener('resize', closeOnScrollOrClick);
    };
  }, [open]);

  const handleOpen = () => {
    if (!hasAnyRune) return;
    updatePopoverPos();
    setOpen(true);
  };

  return (
    <div className="flex items-center gap-0.5 shrink-0">
      {/* Summoner Spells (리플레이에 스펠 ID가 있는 경우에만 표시) */}
      {hasSpells && (
        <div className="flex flex-col gap-0.5">
          <SummonerSpellIcon spellId={spell1} version={version} className={boxCls} />
          <SummonerSpellIcon spellId={spell2} version={version} className={boxCls} />
        </div>
      )}

      {/* Keystone + Sub Rune (호버/클릭 시 세부 룬 팝오버) */}
      <div
        ref={triggerRef}
        onMouseEnter={handleOpen}
        onMouseLeave={() => setOpen(false)}
        onClick={(e) => {
          if (!hasAnyRune) return;
          e.stopPropagation();
          if (open) {
            setOpen(false);
          } else {
            updatePopoverPos();
            setOpen(true);
          }
        }}
        className={`flex flex-col gap-0.5 rounded p-[1px] transition ${
          hasAnyRune ? 'cursor-help hover:bg-amber-500/15' : ''
        }`}
      >
        <RuneIcon
          meta={primaryRune}
          fallbackLabel="룬 정보 없음 (리플레이를 다시 올리면 보강됩니다)"
          className={boxCls}
          isKeystone
        />
        <RuneIcon
          meta={subRune}
          fallbackLabel="보조 룬 정보 없음"
          className={boxCls}
        />
      </div>

      {open &&
        pos &&
        hasAnyRune &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              top: pos.top,
              left: pos.left,
              transform: pos.placeAbove ? 'translateY(-100%)' : undefined,
              zIndex: 9999,
            }}
            className="w-[264px] rounded-xl bg-slate-950/95 border border-slate-700/90 shadow-2xl shadow-black/70 p-3 text-xs text-slate-200 pointer-events-none backdrop-blur-md"
          >
            {/* 주 룬 빌드 */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300 border-b border-slate-800 pb-1">
                {primaryStyleMeta && (
                  <img
                    src={getRuneIconUrl(primaryStyleMeta.icon)}
                    alt={primaryStyleMeta.name}
                    className="w-4 h-4 object-contain"
                  />
                )}
                <span>주 룬 · {primaryStyleMeta?.name ?? '핵심 룬'}</span>
              </div>
              {primaryPerks.length > 0 ? (
                <div className="space-y-1">
                  {primaryPerks.map((id, idx) => {
                    const meta = runeMap[id];
                    return (
                      <div key={`p-${idx}-${id}`} className="flex items-center gap-2">
                        {meta ? (
                          <img
                            src={getRuneIconUrl(meta.icon)}
                            alt={meta.name}
                            className={`${
                              idx === 0
                                ? 'w-5 h-5 border-amber-500/50 bg-slate-900'
                                : 'w-4 h-4 border-slate-700/80 bg-slate-900/80 ml-0.5'
                            } rounded-full border object-contain shrink-0`}
                          />
                        ) : (
                          <span className="w-4 h-4 rounded-full bg-slate-800 inline-block shrink-0" />
                        )}
                        <span
                          className={
                            idx === 0
                              ? 'font-bold text-white text-[11px]'
                              : 'text-slate-300 text-[11px]'
                          }
                        >
                          {meta?.name ?? `룬 #${id}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : primaryRune ? (
                <div className="flex items-center gap-2">
                  <img
                    src={getRuneIconUrl(primaryRune.icon)}
                    alt={primaryRune.name}
                    className="w-5 h-5 rounded-full border border-amber-500/50 bg-slate-900 object-contain"
                  />
                  <span className="font-bold text-white text-[11px]">{primaryRune.name}</span>
                </div>
              ) : null}
            </div>

            {/* 보조 룬 빌드 */}
            {(subRune || secondaryPerks.length > 0) && (
              <div className="mt-2.5 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-300 border-b border-slate-800 pb-1">
                  {subRune && (
                    <img
                      src={getRuneIconUrl(subRune.icon)}
                      alt={subRune.name}
                      className="w-4 h-4 object-contain"
                    />
                  )}
                  <span>보조 룬 · {subRune?.name ?? '-'}</span>
                </div>
                {secondaryPerks.length > 0 && (
                  <div className="space-y-1">
                    {secondaryPerks.map((id, idx) => {
                      const meta = runeMap[id];
                      return (
                        <div key={`s-${idx}-${id}`} className="flex items-center gap-2">
                          {meta ? (
                            <img
                              src={getRuneIconUrl(meta.icon)}
                              alt={meta.name}
                              className="w-4 h-4 ml-0.5 rounded-full border border-slate-700/80 bg-slate-900/80 object-contain shrink-0"
                            />
                          ) : (
                            <span className="w-4 h-4 rounded-full bg-slate-800 inline-block shrink-0" />
                          )}
                          <span className="text-slate-300 text-[11px]">
                            {meta?.name ?? `룬 #${id}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* 능력치 파편 */}
            {validStatPerks.length > 0 && (
              <div className="mt-2.5 pt-2 border-t border-slate-800 space-y-1">
                <div className="text-[10px] font-semibold text-slate-400">능력치 파편</div>
                <div className="space-y-1">
                  {validStatPerks.map((id, idx) => {
                    const meta = getStatPerkMeta(id);
                    return (
                      <div key={`st-${idx}-${id}`} className="flex items-center gap-2">
                        {meta ? (
                          <img
                            src={getRuneIconUrl(meta.icon)}
                            alt={meta.name}
                            className="w-3.5 h-3.5 rounded-full border border-slate-700 bg-slate-900 object-contain shrink-0"
                          />
                        ) : (
                          <span className="w-3.5 h-3.5 rounded-full bg-slate-800 inline-block shrink-0" />
                        )}
                        <span className="text-slate-300 text-[10px]">
                          {meta?.name ?? `파편 #${id}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>,
          document.body
        )}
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
  const itemMap = useItemMap();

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
          <ItemIcon
            key={`slot-${idx}-${itemId}`}
            itemId={itemId}
            version={version}
            tooltip={getItemTooltip(itemId, itemMap)}
          />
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
          tooltip={`와드: ${itemMap[wardId]?.name ?? getTrinketName(wardId)}`}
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
