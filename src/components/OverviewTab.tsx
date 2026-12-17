import React, { useMemo, useState } from 'react';
import {
  Crown,
  Flame,
  Skull,
  Search,
  ArrowUpDown,
  Users,
  Clock,
  Swords,
  ShieldAlert,
} from 'lucide-react';
import type { InhouseSummary } from '../lib/analytics';
import { formatDuration, POSITION_LABELS } from '../lib/analytics';
import { getChampionKoreanName, useChampionNameMap } from '../lib/ddragon';
import { ChampionIcon } from './LoLAssets';

interface OverviewTabProps {
  summary: InhouseSummary;
  myAccountSet: Set<string>;
  onSelectPlayer?: (playerKey: string) => void;
}

type SortField =
  | 'elo'
  | 'winRate'
  | 'games'
  | 'kda'
  | 'avgDmgPer1kGold'
  | 'avgDeadTimeRatio'
  | 'mvpCount';

export const OverviewTab: React.FC<OverviewTabProps> = ({
  summary,
  myAccountSet,
  onSelectPlayer,
}) => {
  const [sortBy, setSortBy] = useState<SortField>('elo');
  const [sortDesc, setSortDesc] = useState(true);
  const [query, setQuery] = useState('');
  const [minGames, setMinGames] = useState<number>(1);
  const champMap = useChampionNameMap();

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortDesc((d) => !d);
    } else {
      setSortBy(field);
      setSortDesc(true);
    }
  };

  const sortedPlayers = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = summary.players.filter((p) => {
      if (p.games < minGames) return false;
      if (!q) return true;
      if (p.name.toLowerCase().includes(q)) return true;
      return p.topChampions.some(
        (c) =>
          c.champion.toLowerCase().includes(q) ||
          getChampionKoreanName(c.champion, champMap).toLowerCase().includes(q)
      );
    });
    return list.sort((a, b) => {
      const diff = a[sortBy] - b[sortBy];
      return sortDesc ? -diff : diff;
    });
  }, [summary.players, sortBy, sortDesc, query, minGames, champMap]);

  const topElo = summary.players[0];
  const topEff = summary.efficiencyLeaders[0];
  const topGray = summary.grayScreenLeaders[0];
  const topCulprit = [...summary.players].sort(
    (a, b) => b.culpritCount - a.culpritCount || a.avgImpactScore - b.avgImpactScore
  )[0];

  return (
    <div className="space-y-6">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>누적 내전 경기</span>
            <Swords className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">{summary.totalMatches}판</div>
          <div className="mt-1 text-[11px] text-slate-500">중복 리플레이 자동 제외</div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>참여 멤버</span>
            <Users className="w-4 h-4 text-sky-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">{summary.uniquePlayers}명</div>
          <div className="mt-1 text-[11px] text-slate-500">고유 소환사 기준</div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>블루 / 레드 승률</span>
            <span className="text-[11px] font-semibold text-sky-400">진영 밸런스</span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-sky-400">
              {summary.blueWinRate.toFixed(0)}%
            </span>
            <span className="text-xs text-slate-500">vs</span>
            <span className="text-lg font-semibold text-rose-400">
              {(100 - summary.blueWinRate).toFixed(0)}%
            </span>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-rose-500/40 overflow-hidden">
            <div
              className="h-full bg-sky-400 rounded-full"
              style={{ width: `${summary.blueWinRate}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>평균 경기 시간</span>
            <Clock className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            {formatDuration(summary.avgDurationSec)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">내전 평균 소요 시간</div>
        </div>
      </div>

      {/* Hall of Fame & Roast Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {topElo && (
          <div className="rounded-xl bg-gradient-to-br from-amber-500/15 via-slate-900 to-slate-900 border border-amber-500/30 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Crown className="w-4 h-4" /> 내전 1황 (ELO 1위)
            </div>
            <div className="mt-2 text-lg font-bold text-white truncate">{topElo.name}</div>
            <div className="mt-1 flex items-center gap-2 text-xs text-slate-300">
              <span className="font-mono font-bold text-amber-300">{topElo.elo} pts</span>
              <span className="text-slate-500">·</span>
              <span>
                {topElo.wins}승 {topElo.losses}패 ({topElo.winRate.toFixed(0)}%)
              </span>
            </div>
          </div>
        )}

        {topEff && (
          <div className="rounded-xl bg-gradient-to-br from-emerald-500/15 via-slate-900 to-slate-900 border border-emerald-500/30 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <Flame className="w-4 h-4" /> 최고 가성비 딜러
            </div>
            <div className="mt-2 text-lg font-bold text-white truncate">{topEff.name}</div>
            <div className="mt-1 text-xs text-slate-300">
              1k골드당{' '}
              <span className="font-mono font-bold text-emerald-300">
                {Math.round(topEff.avgDmgPer1kGold).toLocaleString()}
              </span>
              딜
            </div>
          </div>
        )}

        {topGray && (
          <div className="rounded-xl bg-gradient-to-br from-rose-500/15 via-slate-900 to-slate-900 border border-rose-500/30 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-300">
              <Skull className="w-4 h-4" /> 회색화면 지박령
            </div>
            <div className="mt-2 text-lg font-bold text-white truncate">{topGray.name}</div>
            <div className="mt-1 text-xs text-slate-300">
              경기 시간의{' '}
              <span className="font-mono font-bold text-rose-300">
                {topGray.avgDeadTimeRatio.toFixed(1)}%
              </span>
              를 사망 상태로 보냄
            </div>
          </div>
        )}

        {topCulprit && (
          <div className="rounded-xl bg-gradient-to-br from-purple-500/15 via-slate-900 to-slate-900 border border-purple-500/30 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-purple-300">
              <ShieldAlert className="w-4 h-4" /> 최다 범인 지목
            </div>
            <div className="mt-2 text-lg font-bold text-white truncate">{topCulprit.name}</div>
            <div className="mt-1 text-xs text-slate-300">
              범인{' '}
              <span className="font-mono font-bold text-purple-300">
                {topCulprit.culpritCount}회
              </span>{' '}
              · 평균 임팩트 {topCulprit.avgImpactScore.toFixed(0)}점
            </div>
          </div>
        )}
      </div>

      {/* Main Leaderboard Table */}
      <div className="rounded-2xl bg-slate-900/75 border border-slate-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white">내전 종합 랭킹 보드</h2>
            <p className="text-xs text-slate-400">
              컬럼 헤더를 클릭해 정렬할 수 있습니다. (초기 ELO 1200 · MVP +4 / 범인 -3 보정)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-950 border border-slate-800 p-0.5">
              {[1, 2, 3, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setMinGames(n)}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold transition cursor-pointer ${
                    minGames === n
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  {n === 1 ? '전체' : `${n}판+`}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="멤버 / 챔피언 검색..."
                className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">
                <th className="py-3 px-4 w-12 text-center">#</th>
                <th className="py-3 px-3">플레이어 / 주 라인</th>
                <th
                  onClick={() => handleSort('elo')}
                  className="py-3 px-3 cursor-pointer hover:text-amber-300 select-none"
                >
                  <span className="inline-flex items-center gap-1">
                    ELO <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th
                  onClick={() => handleSort('winRate')}
                  className="py-3 px-3 cursor-pointer hover:text-amber-300 select-none"
                >
                  <span className="inline-flex items-center gap-1">
                    승률 (전적) <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th
                  onClick={() => handleSort('kda')}
                  className="py-3 px-3 cursor-pointer hover:text-amber-300 select-none"
                >
                  <span className="inline-flex items-center gap-1">
                    KDA <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th
                  onClick={() => handleSort('avgDmgPer1kGold')}
                  className="py-3 px-3 cursor-pointer hover:text-amber-300 select-none"
                >
                  <span className="inline-flex items-center gap-1">
                    1k골드당 딜 <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th
                  onClick={() => handleSort('avgDeadTimeRatio')}
                  className="py-3 px-3 cursor-pointer hover:text-amber-300 select-none"
                >
                  <span className="inline-flex items-center gap-1">
                    회색화면% <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th
                  onClick={() => handleSort('mvpCount')}
                  className="py-3 px-3 cursor-pointer hover:text-amber-300 select-none text-center"
                >
                  MVP / 범인
                </th>
                <th className="py-3 px-4">최근 5전</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {sortedPlayers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    <div>조건에 맞는 멤버가 없습니다.</div>
                    {(minGames > 1 || query.trim() !== '') && (
                      <button
                        type="button"
                        onClick={() => {
                          setMinGames(1);
                          setQuery('');
                        }}
                        className="mt-2 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-[11px] font-semibold transition cursor-pointer"
                      >
                        필터 초기화
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                sortedPlayers.map((p, idx) => {
                const mainPos = p.favoritePositions[0]?.position ?? 'UNKNOWN';
                const isMe = myAccountSet.has(p.playerKey);
                return (
                  <tr
                    key={p.playerKey}
                    onClick={() => onSelectPlayer?.(p.playerKey)}
                    className={`transition cursor-pointer ${
                      isMe
                        ? 'bg-emerald-500/10 hover:bg-emerald-500/15'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3 px-4 text-center font-mono font-bold">
                      {idx === 0 ? (
                        <span className="text-amber-400">1</span>
                      ) : idx === 1 ? (
                        <span className="text-slate-200">2</span>
                      ) : idx === 2 ? (
                        <span className="text-orange-400">3</span>
                      ) : (
                        <span className="text-slate-500">{idx + 1}</span>
                      )}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {isMe && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-extrabold shrink-0">
                            ME
                          </span>
                        )}
                        <span className="font-semibold text-white">{p.name}</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 shrink-0">
                          {POSITION_LABELS[mainPos]}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        {p.topChampions.slice(0, 3).map((c) => (
                          <ChampionIcon key={c.champion} champion={c.champion} size="xs" />
                        ))}
                        <span className="text-[11px] text-slate-500">
                          {p.topChampions
                            .slice(0, 3)
                            .map((c) => getChampionKoreanName(c.champion, champMap))
                            .join(', ')}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-mono font-bold text-amber-300">{p.elo}</div>
                      <div
                        className={`text-[10px] font-mono ${
                          p.eloDeltaLast >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {p.eloDeltaLast >= 0 ? `+${p.eloDeltaLast}` : p.eloDeltaLast}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div
                        className={`font-bold ${
                          p.winRate >= 60
                            ? 'text-sky-400'
                            : p.winRate <= 40
                              ? 'text-rose-400'
                              : 'text-slate-200'
                        }`}
                      >
                        {p.winRate.toFixed(1)}%
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {p.wins}승 {p.losses}패 ({p.games}판)
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="font-mono font-semibold text-slate-100">
                        {p.kda.toFixed(2)}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {p.avgKills.toFixed(1)}/{p.avgDeaths.toFixed(1)}/{p.avgAssists.toFixed(1)}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono font-semibold text-emerald-300 whitespace-nowrap">
                      {Math.round(p.avgDmgPer1kGold).toLocaleString()}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`font-mono font-semibold ${
                          p.avgDeadTimeRatio >= 16 ? 'text-rose-400' : 'text-slate-300'
                        }`}
                      >
                        {p.avgDeadTimeRatio.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-mono">
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">
                          🏆 {p.mvpCount}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300">
                          🕵️ {p.culpritCount}
                        </span>
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        {p.recentResults.map((w, i) => (
                          <span
                            key={i}
                            className={`w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center ${
                              w
                                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                                : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            }`}
                          >
                            {w ? 'W' : 'L'}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
