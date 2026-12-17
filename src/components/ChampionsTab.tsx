import React from 'react';
import { Award } from 'lucide-react';
import type { InhouseSummary } from '../lib/analytics';
import { getChampionKoreanName, useChampionNameMap } from '../lib/ddragon';
import { ChampionIcon } from './LoLAssets';

interface ChampionsTabProps {
  summary: InhouseSummary;
}

export const ChampionsTab: React.FC<ChampionsTabProps> = ({ summary }) => {
  const champMap = useChampionNameMap();
  return (
    <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-white">내전 챔피언 메타 &amp; 장인</h2>
          <p className="text-xs text-slate-400">
            우리 내전에서 가장 자주 등장한 챔피언과 최고 성적 보유자(내전 장인)
          </p>
        </div>
        <span className="text-xs font-mono text-slate-400">
          총 {summary.champions.length}종 등장
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">
              <th className="py-3 px-4">챔피언</th>
              <th className="py-3 px-3">픽 수</th>
              <th className="py-3 px-3">승률</th>
              <th className="py-3 px-3">평균 KDA</th>
              <th className="py-3 px-3">평균 딜량</th>
              <th className="py-3 px-3">1k골드당 딜</th>
              <th className="py-3 px-4">내전 장인</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 text-xs">
            {summary.champions.map((c) => (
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
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
