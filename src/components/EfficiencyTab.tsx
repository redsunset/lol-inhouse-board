import React from 'react';
import { Flame, Skull, Eye, Coins } from 'lucide-react';
import type { InhouseSummary } from '../lib/analytics';
import { POSITION_LABELS } from '../lib/analytics';

interface EfficiencyTabProps {
  summary: InhouseSummary;
}

export const EfficiencyTab: React.FC<EfficiencyTabProps> = ({ summary }) => {
  const maxDmgPer1k = Math.max(1, ...summary.players.map((p) => p.avgDmgPer1kGold));
  const maxDeadRatio = Math.max(1, ...summary.players.map((p) => p.avgDeadTimeRatio));

  const byDmgPer1k = [...summary.players].sort((a, b) => b.avgDmgPer1kGold - a.avgDmgPer1kGold);
  const byDeadRatio = [...summary.players].sort((a, b) => b.avgDeadTimeRatio - a.avgDeadTimeRatio);
  const byControlWards = [...summary.players].sort(
    (a, b) => b.avgControlWards - a.avgControlWards
  );

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-slate-900/70 border border-amber-500/25 p-4 text-xs text-slate-300 leading-relaxed">
        <strong className="text-amber-300">가성비 지수란?</strong> 단순 총 딜량이 아니라{' '}
        <span className="text-white font-semibold">1,000골드당 챔피언 딜량</span>과{' '}
        <span className="text-white font-semibold">팀 내 딜 비중 ÷ 팀 내 골드 비중(효율 배수)</span>
        을 함께 계산합니다. <span className="text-emerald-400 font-semibold">1.15x 이상</span>이면
        적은 자원으로 캐리하는 고효율 플레이어,{' '}
        <span className="text-rose-400 font-semibold">0.85x 이하</span>면 골드를 많이 먹고 딜을
        덜 넣은 <strong>먹튀 주의보</strong> 구간입니다.
      </div>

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
              const isGreedy = !isSup && p.avgEfficiencyRatio < 0.85;
              const isMonster = !isSup && p.avgEfficiencyRatio >= 1.15;

              return (
                <div key={p.playerKey} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                      <span className="w-5 font-mono text-slate-500 shrink-0">{idx + 1}.</span>
                      <span className="font-semibold text-white whitespace-nowrap">{p.name}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 whitespace-nowrap shrink-0">
                        {POSITION_LABELS[p.favoritePositions[0]?.position ?? 'UNKNOWN']}
                      </span>
                      {isMonster && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 whitespace-nowrap shrink-0">
                          🔥 가성비 괴물
                        </span>
                      )}
                      {isGreedy && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 whitespace-nowrap shrink-0">
                          💸 먹튀 주의
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-right whitespace-nowrap shrink-0">
                      <span className="font-bold text-white">
                        {Math.round(p.avgDmgPer1kGold).toLocaleString()}
                      </span>
                      <span className="text-slate-500 ml-1.5">
                        ({p.avgEfficiencyRatio.toFixed(2)}x)
                      </span>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        isGreedy
                          ? 'bg-gradient-to-r from-rose-600 to-rose-400'
                          : isMonster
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
            {[...summary.players]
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
    </div>
  );
};
