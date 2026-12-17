import React, { useMemo, useState } from 'react';
import { Award, ArrowUpDown, Search } from 'lucide-react';
import type { InhouseSummary } from '../lib/analytics';
import { getChampionKoreanName, useChampionNameMap } from '../lib/ddragon';
import { ChampionIcon } from './LoLAssets';

interface ChampionsTabProps {
  summary: InhouseSummary;
}

type ChampSortField = 'games' | 'winRate' | 'kda' | 'avgDamage' | 'avgDmgPer1kGold';

export const ChampionsTab: React.FC<ChampionsTabProps> = ({ summary }) => {
  const champMap = useChampionNameMap();
  const [sortBy, setSortBy] = useState<ChampSortField>('games');
  const [sortDesc, setSortDesc] = useState(true);
  const [query, setQuery] = useState('');

  const handleSort = (field: ChampSortField) => {
    if (sortBy === field) {
      setSortDesc((d) => !d);
    } else {
      setSortBy(field);
      setSortDesc(true);
    }
  };

  const sortedChampions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = summary.champions.filter((c) => {
      if (!q) return true;
      const koName = getChampionKoreanName(c.champion, champMap).toLowerCase();
      return (
        c.champion.toLowerCase().includes(q) ||
        koName.includes(q) ||
        (c.topPlayer?.name.toLowerCase().includes(q) ?? false)
      );
    });
    return [...list].sort((a, b) => {
      const diff = a[sortBy] - b[sortBy];
      if (diff !== 0) return sortDesc ? -diff : diff;
      return b.games - a.games;
    });
  }, [summary.champions, sortBy, sortDesc, query, champMap]);

  return (
    <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white">내전 챔피언 메타 &amp; 장인</h2>
          <p className="text-xs text-slate-400">
            컬럼 헤더를 클릭해 정렬할 수 있습니다. (총 {summary.champions.length}종 등장)
          </p>
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="챔피언 / 장인 검색..."
            className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">
              <th className="py-3 px-4">챔피언</th>
              <th
                onClick={() => handleSort('games')}
                className={`py-3 px-3 cursor-pointer hover:text-amber-300 select-none ${
                  sortBy === 'games' ? 'text-amber-300' : ''
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  픽 수 <ArrowUpDown className="w-3 h-3" />
                </span>
              </th>
              <th
                onClick={() => handleSort('winRate')}
                className={`py-3 px-3 cursor-pointer hover:text-amber-300 select-none ${
                  sortBy === 'winRate' ? 'text-amber-300' : ''
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  승률 <ArrowUpDown className="w-3 h-3" />
                </span>
              </th>
              <th
                onClick={() => handleSort('kda')}
                className={`py-3 px-3 cursor-pointer hover:text-amber-300 select-none ${
                  sortBy === 'kda' ? 'text-amber-300' : ''
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  평균 KDA <ArrowUpDown className="w-3 h-3" />
                </span>
              </th>
              <th
                onClick={() => handleSort('avgDamage')}
                className={`py-3 px-3 cursor-pointer hover:text-amber-300 select-none ${
                  sortBy === 'avgDamage' ? 'text-amber-300' : ''
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  평균 딜량 <ArrowUpDown className="w-3 h-3" />
                </span>
              </th>
              <th
                onClick={() => handleSort('avgDmgPer1kGold')}
                className={`py-3 px-3 cursor-pointer hover:text-amber-300 select-none ${
                  sortBy === 'avgDmgPer1kGold' ? 'text-amber-300' : ''
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  1k골드당 딜 <ArrowUpDown className="w-3 h-3" />
                </span>
              </th>
              <th className="py-3 px-4">내전 장인</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 text-xs">
            {sortedChampions.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400">
                  검색 결과가 없습니다.
                </td>
              </tr>
            ) : (
              sortedChampions.map((c) => (
              <tr key={c.champion} className="hover:bg-slate-800/40 transition whitespace-nowrap">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2.5">
                    <ChampionIcon champion={c.champion} size="sm" />
                    <span className="font-bold text-white">
                      {getChampionKoreanName(c.champion, champMap)}
                    </span>
                  </div>
                </td>
                <td className="py-3 px-3 font-mono text-slate-300">
                  {c.games}판 ({((c.games / (summary.totalMatches * 2)) * 100).toFixed(0)}%)
                </td>
                <td className="py-3 px-3">
                  <span
                    className={`font-mono font-bold ${
                      c.winRate >= 60
                        ? 'text-emerald-400'
                        : c.winRate <= 40
                          ? 'text-rose-400'
                          : 'text-slate-200'
                    }`}
                  >
                    {c.winRate.toFixed(0)}%
                  </span>
                  <span className="text-slate-500 ml-1.5">
                    ({c.wins}승 {c.games - c.wins}패)
                  </span>
                </td>
                <td className="py-3 px-3 font-mono">
                  <span className="text-slate-100 font-semibold">{c.kda.toFixed(2)}</span>
                  <span className="text-slate-500 ml-1.5">
                    ({c.avgKills.toFixed(1)}/{c.avgDeaths.toFixed(1)}/{c.avgAssists.toFixed(1)})
                  </span>
                </td>
                <td className="py-3 px-3 font-mono text-slate-300">
                  {Math.round(c.avgDamage).toLocaleString()}
                </td>
                <td className="py-3 px-3 font-mono font-semibold text-emerald-300">
                  {Math.round(c.avgDmgPer1kGold).toLocaleString()}
                </td>
                <td className="py-3 px-4">
                  {c.topPlayer && (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-200">
                      <Award className="w-3 h-3 text-amber-400" />
                      {c.topPlayer.name} ({c.topPlayer.wins}승/{c.topPlayer.games}판)
                    </span>
                  )}
                </td>
              </tr>
            ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
