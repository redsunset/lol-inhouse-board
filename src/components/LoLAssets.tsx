import React, { useState } from 'react';
import { getChampionIconUrl, getItemIconUrl, useDDragonVersion } from '../lib/ddragon';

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

interface ItemIconRowProps {
  items: number[];
  max?: number;
}

export const ItemIconRow: React.FC<ItemIconRowProps> = ({ items, max = 6 }) => {
  const version = useDDragonVersion();
  const validItems = items.filter((id) => id > 0).slice(0, max);

  if (validItems.length === 0) {
    return <span className="text-[10px] text-slate-600">-</span>;
  }

  return (
    <div className="flex items-center gap-0.5 shrink-0">
      {validItems.map((itemId, idx) => (
        <ItemIcon key={`${itemId}-${idx}`} itemId={itemId} version={version} />
      ))}
    </div>
  );
};

const ItemIcon: React.FC<{ itemId: number; version: string }> = ({ itemId, version }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div className="w-5 h-5 rounded bg-slate-800/80 border border-slate-700/60 shrink-0" />
    );
  }

  return (
    <img
      src={getItemIconUrl(itemId, version)}
      alt={`Item ${itemId}`}
      title={`Item #${itemId}`}
      loading="lazy"
      onError={() => setFailed(true)}
      className="w-5 h-5 rounded border border-slate-700/80 bg-slate-950 object-cover shrink-0"
    />
  );
};
