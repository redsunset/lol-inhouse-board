import React, { useMemo, useState } from 'react';
import {
  UserCheck,
  Flame,
  Trophy,
  Skull,
  Swords,
  Layers,
  ChevronRight,
  Search,
  ChevronDown,
} from 'lucide-react';
import type { PersonalSummary } from '../lib/personalAnalytics';
import type { Position } from '../types/rofl';
import { formatDuration, formatKda, POSITION_LABELS } from '../lib/analytics';
import { getChampionKoreanName, useChampionNameMap } from '../lib/ddragon';
import { NO_MY_ACCOUNT_OVERRIDE } from '../lib/myAccounts';
import { ChampionIcon, ItemIconRow, SpellAndRuneStack } from './LoLAssets';

interface PersonalTabProps {
  summary: PersonalSummary;
  myAccountKeys: string[];
  includeInhouse: boolean;
  onToggleIncludeInhouse: (next: boolean) => void;
  onOpenAccountModal: () => void;
  onSelectMatch: (matchId: string) => void;
}

export const PersonalTab: React.FC<PersonalTabProps> = ({
  summary,
  myAccountKeys,
  includeInhouse,
  onToggleIncludeInhouse,
  onOpenAccountModal,
  onSelectMatch,
}) => {
  const champMap = useChampionNameMap();
  const [posFilter, setPosFilter] = useState<'ALL' | Position>('ALL');
  const [resultFilter, setResultFilter] = useState<'ALL' | 'WIN' | 'LOSS'>('ALL');
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(15);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return summary.entries.filter(({ me }) => {
      if (posFilter !== 'ALL' && me.position !== posFilter) return false;
      if (resultFilter === 'WIN' && !me.win) return false;
      if (resultFilter === 'LOSS' && me.win) return false;
      if (q) {
        const koChamp = getChampionKoreanName(me.champion, champMap).toLowerCase();
        const matchChamp = me.champion.toLowerCase().includes(q) || koChamp.includes(q);
        const matchName = me.name.toLowerCase().includes(q);
        if (!matchChamp && !matchName) return false;
      }
      return true;
    });
  }, [summary.entries, posFilter, resultFilter, query, champMap]);

  const hasActiveFilter = posFilter !== 'ALL' || resultFilter !== 'ALL' || query.trim() !== '';
  const filteredWins = filteredEntries.filter((e) => e.me.win).length;
  const visibleEntries = filteredEntries.slice(0, visibleCount);
  const remainingCount = filteredEntries.length - visibleEntries.length;

  const resetFilters = () => {
    setPosFilter('ALL');
    setResultFilter('ALL');
    setQuery('');
    setVisibleCount(15);
  };

  return (
    <div className="space-y-6">
      {/* Top Bar: Connected Accounts + Include Inhouse Toggle */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300 whitespace-nowrap">
            <UserCheck className="w-4 h-4" />
            내 계정 ({myAccountKeys.length}개):
          </div>
          {myAccountKeys.length === 0 && summary.totalGames === 0 ? (
            <span className="text-xs text-slate-400">아직 선택되지 않음</span>
          ) : (
            summary.accounts.length > 0 ? (
              summary.accounts.map((acc) => (
                <span
                  key={acc.playerKey}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-200 border border-emerald-500/30 text-xs font-semibold whitespace-nowrap"
                >
                  <span className="text-[10px] px-1 rounded bg-emerald-500 text-slate-950 font-extrabold">
                    ME
                  </span>
                  {acc.name}
                  <span className="text-[10px] text-emerald-300/70 font-mono">
                    {acc.games}판
                  </span>
                </span>
              ))
            ) : (
              myAccountKeys.map((key) => (
                <span
                  key={key}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-200 border border-emerald-500/30 text-xs font-semibold whitespace-nowrap"
                >
                  <span className="text-[10px] px-1 rounded bg-emerald-500 text-slate-950 font-extrabold">
                    ME
                  </span>
                  {key}
                </span>
              ))
            )
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none whitespace-nowrap">
            <input
              type="checkbox"
              checked={includeInhouse}
              onChange={(e) => onToggleIncludeInhouse(e.target.checked)}
              className="rounded border-slate-600 bg-slate-950 text-emerald-500 focus:ring-emerald-500"
            />
            내전 경기 기록도 합산
          </label>

          <button
            type="button"
            onClick={onOpenAccountModal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/35 transition cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5" />
            내 계정 관리
          </button>
        </div>
      </div>

      {myAccountKeys.length === 0 && summary.totalGames === 0 ? (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-10 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
            <UserCheck className="w-6 h-6 text-emerald-400" />
          </div>
          <h3 className="text-base font-bold text-white">내 계정을 먼저 선택해 주세요</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
            본계정과 부계정을 모두 체크해 두면, 어떤 계정으로 플레이한 `.rofl` 리플레이를 올려도
            자동으로 <strong>내 전적(ME)</strong>으로 인식해 하나로 통합 분석합니다.
          </p>
          <button
            type="button"
            onClick={onOpenAccountModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition cursor-pointer"
          >
            <UserCheck className="w-4 h-4" />
            내 계정 선택하기
          </button>
        </div>
      ) : summary.totalGames === 0 ? (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-10 text-center space-y-2">
          <h3 className="text-base font-bold text-white">선택한 계정의 경기가 없습니다</h3>
          <p className="text-xs text-slate-400">
            개인 전적 `.rofl` 파일을 드래그&amp;드롭하거나, 상단의{' '}
            <strong className="text-slate-200">「내전 경기 기록도 합산」</strong>을 체크해 보세요.
          </p>
        </div>
      ) : (
        <>
          {/* Personal KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>통합 전적 &amp; 승률</span>
                <Trophy className="w-4 h-4 text-amber-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span
                  className={`text-2xl font-bold ${
                    summary.winRate >= 55
                      ? 'text-sky-400'
                      : summary.winRate <= 45
                        ? 'text-rose-400'
                        : 'text-white'
                  }`}
                >
                  {summary.winRate.toFixed(1)}%
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  {summary.wins}승 {summary.losses}패
                </span>
              </div>
              <div className="mt-2 flex items-center gap-1">
                {summary.recentResults.slice(0, 8).map((w, i) => (
                  <span
                    key={i}
                    className={`w-4 h-4 rounded text-[9px] font-bold flex items-center justify-center ${
                      w
                        ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                        : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    }`}
                  >
                    {w ? 'W' : 'L'}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>평균 KDA</span>
                <Swords className="w-4 h-4 text-sky-400" />
              </div>
              <div className="mt-2 text-2xl font-bold font-mono text-white">
                {summary.kda.toFixed(2)}
              </div>
              <div className="mt-1 text-xs font-mono text-slate-400">
                {summary.avgKills.toFixed(1)} / {summary.avgDeaths.toFixed(1)} /{' '}
                {summary.avgAssists.toFixed(1)}
              </div>
            </div>

            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>1,000골드당 딜량</span>
                <Flame className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold font-mono text-emerald-300">
                  {Math.round(summary.avgDmgPer1kGold).toLocaleString()}
                </span>
                <span className="text-xs font-mono text-slate-500">딜/1kG</span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500">
                평균 딜량 {Math.round(summary.avgDamage).toLocaleString()}
              </div>
            </div>

            <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>생존 &amp; 임팩트</span>
                <Skull className="w-4 h-4 text-rose-400" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold font-mono text-white">
                  {summary.avgImpactScore.toFixed(0)}점
                </span>
                <span className="text-xs font-mono text-rose-300">
                  회색화면 {summary.avgDeadTimeRatio.toFixed(1)}%
                </span>
              </div>
              <div className="mt-1 text-[11px] text-slate-400 font-mono">
                🏆 MVP {summary.mvpCount} · ⭐ ACE {summary.aceCount} · 🕵️ 범인 {summary.culpritCount}
              </div>
            </div>
          </div>

          {/* Account Breakdown + Position Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Multi-Account Breakdown */}
            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5">
              <div className="flex items-center gap-2 mb-3.5">
                <Layers className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">계정별 성적 (본계 · 부계 비교)</h3>
              </div>
              <div className="space-y-2">
                {summary.accounts.map((acc) => (
                  <div
                    key={acc.playerKey}
                    className="rounded-xl bg-slate-950/60 border border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-extrabold shrink-0">
                        ME
                      </span>
                      <span className="font-bold text-white truncate">{acc.name}</span>
                      <span className="text-[11px] text-slate-500 whitespace-nowrap">
                        {acc.games}판
                      </span>
                    </div>
                    <div className="flex items-center gap-4 font-mono whitespace-nowrap shrink-0">
                      <span
                        className={`font-bold ${
                          acc.winRate >= 55
                            ? 'text-sky-400'
                            : acc.winRate <= 45
                              ? 'text-rose-400'
                              : 'text-slate-200'
                        }`}
                      >
                        {acc.winRate.toFixed(0)}% ({acc.wins}W {acc.games - acc.wins}L)
                      </span>
                      <span className="text-slate-300">KDA {acc.kda.toFixed(2)}</span>
                      <span className="text-emerald-300 hidden sm:inline">
                        {Math.round(acc.avgDmgPer1kGold)}/1kG
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Position Breakdown */}
            <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5">
              <div className="flex items-center gap-2 mb-3.5">
                <Swords className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white">라인별 성적</h3>
              </div>
              <div className="space-y-2">
                {summary.positions.map((pos) => (
                  <div
                    key={pos.position}
                    className="rounded-xl bg-slate-950/60 border border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-amber-300 font-bold text-[11px]">
                        {POSITION_LABELS[pos.position]}
                      </span>
                      <span className="text-slate-400 font-mono">{pos.games}판</span>
                    </div>
                    <div className="flex items-center gap-4 font-mono whitespace-nowrap">
                      <span
                        className={`font-bold ${
                          pos.winRate >= 55
                            ? 'text-sky-400'
                            : pos.winRate <= 45
                              ? 'text-rose-400'
                              : 'text-slate-200'
                        }`}
                      >
                        {pos.winRate.toFixed(0)}% ({pos.wins}승 {pos.games - pos.wins}패)
                      </span>
                      <span className="text-slate-300">KDA {pos.kda.toFixed(2)}</span>
                      <span className="text-emerald-300 hidden sm:inline">
                        {Math.round(pos.avgDmgPer1kGold)}/1kG
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Personal Most Champions */}
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">내 모스트 챔피언</h3>
              <span className="text-xs text-slate-400 font-mono">
                {summary.champions.length}종 플레이
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-950/50 text-[11px] text-slate-400 whitespace-nowrap">
                    <th className="py-2.5 px-4">챔피언</th>
                    <th className="py-2.5 px-3">전적 / 승률</th>
                    <th className="py-2.5 px-3">KDA</th>
                    <th className="py-2.5 px-3">평균 딜량</th>
                    <th className="py-2.5 px-3">1k골드당 딜</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 whitespace-nowrap">
                  {summary.champions.map((c) => (
                    <tr key={c.champion} className="hover:bg-slate-800/40 transition">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <ChampionIcon champion={c.champion} size="sm" />
                          <span className="font-bold text-white">
                            {getChampionKoreanName(c.champion, champMap)}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono">
                        <span
                          className={`font-bold ${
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
                      <td className="py-2.5 px-3 font-mono">
                        <span className="font-semibold text-white">{c.kda.toFixed(2)}</span>
                        <span className="text-slate-500 ml-1.5">
                          ({c.avgKills.toFixed(1)}/{c.avgDeaths.toFixed(1)}/{c.avgAssists.toFixed(1)})
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-300">
                        {Math.round(c.avgDamage).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-mono">
                        <span className="font-bold text-emerald-300">
                          {Math.round(c.avgDmgPer1kGold).toLocaleString()}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Personal Match History Cards */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white">
                  내 경기 기록 ({filteredEntries.length}
                  {hasActiveFilter ? ` / ${summary.entries.length}` : ''}판)
                </h3>
                {hasActiveFilter && filteredEntries.length > 0 && (
                  <span className="text-[11px] font-mono text-slate-400">
                    {filteredWins}승 {filteredEntries.length - filteredWins}패 (
                    {((filteredWins / filteredEntries.length) * 100).toFixed(0)}%)
                  </span>
                )}
              </div>
              <span className="text-[11px] text-slate-400">
                경기를 클릭하면 10명 상세 스코어보드로 이동합니다
              </span>
            </div>

            {/* Filter Bar */}
            <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['ALL', 'WIN', 'LOSS'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setResultFilter(r);
                      setVisibleCount(15);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                      resultFilter === r
                        ? r === 'WIN'
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                          : r === 'LOSS'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-slate-950/60 text-slate-400 border border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {r === 'ALL' ? '전체' : r === 'WIN' ? '승리' : '패배'}
                  </button>
                ))}

                <div className="w-px h-4 bg-slate-800 mx-0.5 hidden sm:block" />

                {(['ALL', 'TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'] as const).map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => {
                      setPosFilter(pos);
                      setVisibleCount(15);
                    }}
                    className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                      posFilter === pos
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        : 'bg-slate-950/60 text-slate-400 border border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {pos === 'ALL' ? '전 라인' : POSITION_LABELS[pos]}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-48">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setVisibleCount(15);
                    }}
                    placeholder="챔피언 · 계정 검색..."
                    className="w-full pl-8 pr-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                  >
                    초기화
                  </button>
                )}
              </div>
            </div>

            {filteredEntries.length === 0 ? (
              <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-8 text-center text-xs text-slate-400">
                조건에 맞는 경기가 없습니다.
              </div>
            ) : (
              <div className="space-y-2">
                {visibleEntries.map(({ match, me, metrics }) => {
                const isPersonal = match.category === 'personal';
                const isDirectOverride =
                  Boolean(match.myPlayerKeyOverride) &&
                  match.myPlayerKeyOverride !== NO_MY_ACCOUNT_OVERRIDE;
                return (
                  <div
                    key={`${match.id}-${me.playerKey}`}
                    onClick={() => onSelectMatch(match.id)}
                    className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 cursor-pointer transition ${
                      me.win
                        ? 'bg-sky-950/20 border-sky-500/30 hover:border-sky-400/60'
                        : 'bg-rose-950/20 border-rose-500/30 hover:border-rose-400/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div
                        className={`w-1.5 self-stretch rounded-full shrink-0 ${
                          me.win ? 'bg-sky-400' : 'bg-rose-400'
                        }`}
                      />
                      <ChampionIcon champion={me.champion} size="lg" />
                      <SpellAndRuneStack
                        summonerSpells={me.summonerSpells}
                        keystoneId={me.keystoneId}
                        primaryRuneStyle={me.primaryRuneStyle}
                        subRuneStyle={me.subRuneStyle}
                        perks={me.perks}
                        statPerks={me.statPerks}
                        size="md"
                      />
                      <div className="min-w-0 ml-0.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-xs font-extrabold whitespace-nowrap ${
                              me.win ? 'text-sky-300' : 'text-rose-300'
                            }`}
                          >
                            {me.win ? '승리' : '패배'}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold whitespace-nowrap">
                            {POSITION_LABELS[me.position]}
                          </span>
                          <span
                            className={`text-[10px] px-1.5 py-0.5 rounded font-semibold whitespace-nowrap ${
                              isPersonal
                                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                                : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                            }`}
                          >
                            {isPersonal ? '개인' : '내전'}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 whitespace-nowrap">
                            <span className="text-[9px] px-1 rounded bg-emerald-500 text-slate-950 font-extrabold">
                              {isDirectOverride ? 'ME · 지정' : 'ME'}
                            </span>
                            {me.name}
                          </span>
                          {metrics.roleTag === 'MVP' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-extrabold">
                              MVP
                            </span>
                          )}
                          {metrics.roleTag === 'ACE' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/25 text-sky-300 font-bold">
                              ACE
                            </span>
                          )}
                          {metrics.roleTag === 'CULPRIT' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-300 font-bold">
                              🕵️ 범인
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1 flex flex-wrap items-center gap-2 whitespace-nowrap">
                          <span>{getChampionKoreanName(me.champion, champMap)}</span>
                          <span>·</span>
                          <span>{formatDuration(match.gameDurationSec)}</span>
                          <span>·</span>
                          <span>
                            {new Date(match.playedAt).toLocaleDateString('ko-KR', {
                              month: 'short',
                              day: 'numeric',
                            })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="w-full sm:w-auto flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-3 sm:gap-4 text-xs shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/60">
                      <div className="font-mono whitespace-nowrap sm:w-[124px] shrink-0">
                        <div className="font-bold text-white">
                          {me.kills} / <span className="text-rose-400">{me.deaths}</span> / {me.assists}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {formatKda(me.kills, me.deaths, me.assists)} KDA · CS {me.cs}
                        </div>
                      </div>

                      <div className="font-mono whitespace-nowrap sm:w-[104px] shrink-0">
                        <div className="font-bold text-emerald-300">
                          {Math.round(metrics.dmgPer1kGold).toLocaleString()}/1kG
                        </div>
                        <div className="text-[11px] text-slate-400">
                          시야 {me.visionScore} · 핑와 {me.controlWardsBought}
                        </div>
                      </div>

                      <ItemIconRow items={me.items} trinket={me.trinket} />

                      <ChevronRight className="w-4 h-4 text-slate-500 hidden sm:block shrink-0" />
                    </div>
                  </div>
                );
                })}

                {remainingCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 15)}
                    className="w-full py-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <ChevronDown className="w-4 h-4" />
                    이전 경기 더보기 ({remainingCount}판 남음)
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
