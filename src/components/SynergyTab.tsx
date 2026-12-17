import React, { useMemo, useState } from 'react';
import { HeartHandshake, Zap, Swords, UserCheck } from 'lucide-react';
import type { InhouseSummary } from '../lib/analytics';
import type { ParsedMatch } from '../types/rofl';

interface SynergyTabProps {
  summary: InhouseSummary;
  matches: ParsedMatch[];
  initialPlayerKey?: string;
}

export const SynergyTab: React.FC<SynergyTabProps> = ({
  summary,
  matches,
  initialPlayerKey,
}) => {
  const [selectedKey, setSelectedKey] = useState<string>(
    initialPlayerKey || summary.players[0]?.playerKey || ''
  );

  React.useEffect(() => {
    if (initialPlayerKey && summary.players.some((p) => p.playerKey === initialPlayerKey)) {
      setSelectedKey(initialPlayerKey);
      return;
    }
    if (!summary.players.some((p) => p.playerKey === selectedKey)) {
      setSelectedKey(summary.players[0]?.playerKey || '');
    }
  }, [initialPlayerKey, summary.players, selectedKey]);

  // 선택된 멤버의 개인별 파트너/천적 분석
  const personalRelations = useMemo(() => {
    if (!selectedKey) return { allies: [], enemies: [] };
    const allyMap = new Map<string, { name: string; games: number; wins: number }>();
    const enemyMap = new Map<string, { name: string; games: number; wins: number }>();

    for (const m of matches) {
      const me = m.players.find((p) => p.playerKey === selectedKey);
      if (!me) continue;

      for (const other of m.players) {
        if (other.playerKey === selectedKey) continue;
        if (other.team === me.team) {
          const cur = allyMap.get(other.playerKey) ?? { name: other.name, games: 0, wins: 0 };
          cur.games += 1;
          if (me.win) cur.wins += 1;
          allyMap.set(other.playerKey, cur);
        } else {
          const cur = enemyMap.get(other.playerKey) ?? { name: other.name, games: 0, wins: 0 };
          cur.games += 1;
          if (me.win) cur.wins += 1;
          enemyMap.set(other.playerKey, cur);
        }
      }
    }

    const toList = (map: Map<string, { name: string; games: number; wins: number }>) =>
      [...map.entries()]
        .map(([key, v]) => ({
          key,
          name: v.name,
          games: v.games,
          wins: v.wins,
          winRate: (v.wins / v.games) * 100,
        }))
        .sort((a, b) => b.winRate - a.winRate || b.games - a.games);

    return {
      allies: toList(allyMap),
      enemies: toList(enemyMap),
    };
  }, [matches, selectedKey]);

  const selectedPlayer = summary.players.find((p) => p.playerKey === selectedKey);

  return (
    <div className="space-y-6">
      {/* Top Duo / Worst Duo / Nemesis Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Best Duos */}
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5">
          <div className="flex items-center gap-2 mb-4">
            <HeartHandshake className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold text-white">황금 듀오 TOP</h2>
          </div>
          {summary.bestDuos.length === 0 ? (
            <p className="text-xs text-slate-500">같은 팀으로 2판 이상 함께한 기록이 부족합니다.</p>
          ) : (
            <div className="space-y-2.5">
              {summary.bestDuos.map((d) => (
                <div
                  key={`${d.playerAKey}-${d.playerBKey}`}
                  className="rounded-xl bg-slate-950/70 border border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">
                      {d.playerAName}{' '}
                      <span className="text-emerald-400 font-normal">&amp;</span> {d.playerBName}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {d.wins}승 {d.games - d.wins}패 ({d.games}판)
                    </div>
                  </div>
                  <span className="font-mono font-bold text-emerald-400 shrink-0">
                    {d.winRate.toFixed(0)}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Worst Duos */}
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Zap className="w-5 h-5 text-rose-400" />
            <h2 className="text-base font-bold text-white">재앙의 듀오 (필패 조합)</h2>
          </div>
          {summary.worstDuos.length === 0 ? (
            <p className="text-xs text-slate-500">기록이 부족합니다.</p>
          ) : (
            <div className="space-y-2.5">
              {summary.worstDuos.map((d) => (
                <div
                  key={`${d.playerAKey}-${d.playerBKey}`}
                  className="rounded-xl bg-slate-950/70 border border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">
                      {d.playerAName}{' '}
                      <span className="text-rose-400 font-normal">&amp;</span> {d.playerBName}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      {d.wins}승 {d.games - d.wins}패 ({d.games}판)
                    </div>
                  </div>
                  <span className="font-mono font-bold text-rose-400 shrink-0">
                    {d.winRate.toFixed(0)}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Nemesis */}
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Swords className="w-5 h-5 text-amber-400" />
            <h2 className="text-base font-bold text-white">천적 관계 (상대 전적 압도)</h2>
          </div>
          {summary.nemesisPairs.length === 0 ? (
            <p className="text-xs text-slate-500">뚜렷한 천적 관계가 아직 없습니다.</p>
          ) : (
            <div className="space-y-2.5">
              {summary.nemesisPairs.slice(0, 6).map((n) => (
                <div
                  key={`${n.playerAKey}>>${n.playerBKey}`}
                  className="rounded-xl bg-slate-950/70 border border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">
                      <span className="text-amber-300">{n.playerAName}</span>
                      <span className="text-slate-500 mx-1.5">▶</span>
                      <span className="text-slate-300">{n.playerBName}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono">
                      상대 전적 {n.wins}승 {n.games - n.wins}패 ({n.games}판)
                    </div>
                  </div>
                  <span className="font-mono font-bold text-amber-300 shrink-0">
                    {n.winRate.toFixed(0)}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Individual Player Matchup Explorer */}
      <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="text-base font-bold text-white">개인별 상성 조회기</h2>
              <p className="text-xs text-slate-400">
                멤버를 선택하면 같은 팀 시너지와 상대 팀 승률을 한눈에 확인합니다.
              </p>
            </div>
          </div>

          <select
            value={selectedKey}
            onChange={(e) => setSelectedKey(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
          >
            {summary.players.map((p) => (
              <option key={p.playerKey} value={p.playerKey}>
                {p.name} ({p.elo} ELO · {p.games}판)
              </option>
            ))}
          </select>
        </div>

        {selectedPlayer && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <h3 className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-3">
                같은 팀일 때 승률 ({selectedPlayer.name} + 파트너)
              </h3>
              <div className="space-y-2">
                {personalRelations.allies.map((a) => (
                  <div
                    key={a.key}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/60 border border-slate-800/80 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-slate-200 truncate">{a.name}</span>
                    <div className="flex items-center gap-3 font-mono shrink-0">
                      <span className="text-slate-500">
                        {a.wins}승 {a.games - a.wins}패
                      </span>
                      <span
                        className={`w-12 text-right font-bold ${
                          a.winRate >= 60
                            ? 'text-emerald-400'
                            : a.winRate <= 40
                              ? 'text-rose-400'
                              : 'text-slate-300'
                        }`}
                      >
                        {a.winRate.toFixed(0)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-3">
                상대 팀으로 만났을 때 ({selectedPlayer.name} vs 상대)
              </h3>
              <div className="space-y-2">
                {personalRelations.enemies.map((e) => (
                  <div
                    key={e.key}
                    className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/60 border border-slate-800/80 px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-slate-200 truncate">{e.name}</span>
                    <div className="flex items-center gap-3 font-mono shrink-0">
                      <span className="text-slate-500">
                        {e.wins}승 {e.games - e.wins}패
                      </span>
                      <span
                        className={`w-12 text-right font-bold ${
                          e.winRate >= 60
                            ? 'text-sky-400'
                            : e.winRate <= 40
                              ? 'text-rose-400'
                              : 'text-slate-300'
                        }`}
                      >
                        {e.winRate.toFixed(0)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
