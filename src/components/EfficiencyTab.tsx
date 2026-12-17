import React, { useMemo, useState } from 'react';
import { Flame, Skull, Eye, Coins } from 'lucide-react';
import type { InhouseSummary } from '../lib/analytics';
import { POSITION_LABELS } from '../lib/analytics';

interface EfficiencyTabProps {
  summary: InhouseSummary;
}

export const EfficiencyTab: React.FC<EfficiencyTabProps> = ({ summary }) => {
  const [minGames, setMinGames] = useState<number>(1);

  const eligiblePlayers = useMemo(
    () => summary.players.filter((p) => p.games >= minGames),
    [summary.players, minGames]
  );

  const maxDmgPer1k = Math.max(1, ...eligiblePlayers.map((p) => p.avgDmgPer1kGold));
  const maxDeadRatio = Math.max(1, ...eligiblePlayers.map((p) => p.avgDeadTimeRatio));

  const byDmgPer1k = [...eligiblePlayers].sort((a, b) => b.avgDmgPer1kGold - a.avgDmgPer1kGold);
  const byDeadRatio = [...eligiblePlayers].sort((a, b) => b.avgDeadTimeRatio - a.avgDeadTimeRatio);
  const byControlWards = [...eligiblePlayers].sort(
    (a, b) => b.avgControlWards - a.avgControlWards
  );

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-slate-900/70 border border-amber-500/25 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300 leading-relaxed">
        <div className="min-w-0 flex-1">
          <strong className="text-amber-300">1,000골드당 딜량이란?</strong> 단순 총 딜량이 아니라{' '}
          <span className="text-white font-semibold">획득한 1,000골드당 챔피언에게 넣은 딜량</span>을
          비교합니다. 같은 골드를 먹었을 때 누가 더 많은 화력을 뿜어내는지 한눈에 확인할 수 있습니다.
        </div>
        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-950 border border-slate-800 p-0.5 shrink-0">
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
      </div>

      {eligiblePlayers.length === 0 ? (
        <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-10 text-center space-y-3 text-xs text-slate-400">
          <div>최소 {minGames}판 이상 플레이한 멤버가 없습니다.</div>
          <button
            type="button"
            onClick={() => setMinGames(1)}
            className="px-3.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold transition cursor-pointer"
          >
            전체 멤버 보기
          </button>
        </div>
      ) : (
        <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gold-to-Damage Efficiency Ranking */}
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-emerald-400" />
              <h2 className="text-base font-bold text-white">1,000골드당 딜량 (가성비 랭킹)</h2>
            </div>
            <span className="text-[11px] text-slate-400">높을수록 고효율</span>
          </div>

          <div className="space-y-3">
            {byDmgPer1k.map((p, idx) => {
              const pct = (p.avgDmgPer1kGold / maxDmgPer1k) * 100;
              const isSup = p.favoritePositions[0]?.position === 'UTILITY';
              const isTopDealer = !isSup && idx === 0;

              return (
                <div key={p.playerKey} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                      <span className="w-5 font-mono text-slate-500 shrink-0">{idx + 1}.</span>
                      <span className="font-semibold text-white whitespace-nowrap">{p.name}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 whitespace-nowrap shrink-0">
                        {POSITION_LABELS[p.favoritePositions[0]?.position ?? 'UNKNOWN']}
                      </span>
                      {isTopDealer && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 whitespace-nowrap shrink-0">
                          🔥 1kG 딜 1위
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-right whitespace-nowrap shrink-0">
                      <span className="font-bold text-white">
                        {Math.round(p.avgDmgPer1kGold).toLocaleString()}
                      </span>
                      <span className="text-slate-500 ml-1">딜/1kG</span>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isTopDealer
                          ? 'bg-gradient-to-r from-emerald-600 to-emerald-400'
                          : 'bg-gradient-to-r from-sky-600 to-sky-400'
                      }`}
                      style={{ width: `${Math.max(6, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Gray Screen Ratio Ranking */}
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Skull className="w-5 h-5 text-rose-400" />
              <h2 className="text-base font-bold text-white">회색화면 지분율 랭킹</h2>
            </div>
            <span className="text-[11px] text-slate-400">전체 경기 중 사망 시간 비율</span>
          </div>

          <div className="space-y-3">
            {byDeadRatio.map((p, idx) => {
              const pct = (p.avgDeadTimeRatio / maxDeadRatio) * 100;
              return (
                <div key={p.playerKey} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="w-5 font-mono text-slate-500 shrink-0">{idx + 1}.</span>
                      <span className="font-semibold text-white whitespace-nowrap">{p.name}</span>
                      {idx === 0 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 whitespace-nowrap shrink-0">
                          💀 지박령 1위
                        </span>
                      )}
                    </div>
                    <div className="font-mono whitespace-nowrap shrink-0">
                      <span className="font-bold text-rose-300">
                        {p.avgDeadTimeRatio.toFixed(1)}%
                      </span>
                      <span className="text-slate-500 ml-1.5">
                        (평균 {p.avgDeaths.toFixed(1)}데스)
                      </span>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-slate-600 via-rose-600 to-rose-400"
                      style={{ width: `${Math.max(6, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Vision & Control Wards + Gold Spent */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Eye className="w-5 h-5 text-sky-400" />
            <h2 className="text-base font-bold text-white">제어와드 &amp; 시야 기여도</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {byControlWards.map((p) => (
              <div
                key={p.playerKey}
                className="rounded-xl bg-slate-950/70 border border-slate-800 px-3.5 py-2.5 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-semibold text-white flex items-center gap-1.5">
                    {p.name}
                    {p.avgControlWards < 0.5 && (
                      <span className="text-[10px] text-rose-400">🙈 핑와 0</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    평균 시야점수 {p.avgVisionScore.toFixed(1)}
                  </div>
                </div>
                <div className="text-right font-mono">
                  <div className="font-bold text-sky-300">
                    {p.avgControlWards.toFixed(1)}개
                  </div>
                  <div className="text-[10px] text-slate-500">판당 핑와</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Coins className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-bold text-white">평균 골드 수급 vs 평균 딜량</h2>
          </div>
          <div className="space-y-2.5">
            {[...eligiblePlayers]
              .sort((a, b) => b.avgGold - a.avgGold)
              .slice(0, 8)
              .map((p) => (
                <div
                  key={p.playerKey}
                  className="rounded-xl bg-slate-950/70 border border-slate-800 px-3.5 py-2 flex items-center justify-between text-xs"
                >
                  <span className="font-semibold text-white">{p.name}</span>
                  <div className="flex items-center gap-4 font-mono">
                    <span className="text-amber-300">
                      {Math.round(p.avgGold).toLocaleString()} G
                    </span>
                    <span className="text-slate-500">→</span>
                    <span className="text-emerald-300 font-bold">
                      {Math.round(p.avgDamage).toLocaleString()} 딜
                    </span>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
