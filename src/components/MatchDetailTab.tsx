import React, { useMemo, useState } from 'react';
import {
  Trophy,
  ShieldAlert,
  Flame,
  Trash2,
  Swords,
  Star,
  ArrowLeftRight,
  UserCheck,
  Search,
  ChevronDown,
} from 'lucide-react';
import type {
  InhouseGroup,
  MatchCategory,
  ParsedMatch,
  PlayerMatchStats,
  TeamId,
} from '../types/rofl';
import { resolveMatchGroupId } from '../lib/inhouseGroups';
import {
  isMyPlayerInMatch,
  NO_MY_ACCOUNT_OVERRIDE,
  resolveMyPlayersInMatch,
} from '../lib/myAccounts';
import {
  analyzeMatchEfficiency,
  buildLaneMatchups,
  formatDuration,
  formatKda,
  POSITION_LABELS,
} from '../lib/analytics';
import { getChampionKoreanName, useChampionNameMap } from '../lib/ddragon';
import { ChampionIcon, ItemIconRow, SpellAndRuneStack } from './LoLAssets';

interface MatchDetailTabProps {
  mode: MatchCategory;
  matches: ParsedMatch[];
  inhouseGroups: InhouseGroup[];
  myAccountSet: Set<string>;
  selectedMatchId?: string;
  onSelectMatchId: (id: string) => void;
  onDeleteMatch: (id: string) => void;
  onMoveMatch: (id: string, target: { category: MatchCategory; inhouseGroupId?: string }) => void;
  onOverrideMatchAccount: (id: string, playerKeyOverride?: string) => void;
}

const POSITION_SORT_RANK: Record<PlayerMatchStats['position'], number> = {
  TOP: 0,
  JUNGLE: 1,
  MIDDLE: 2,
  BOTTOM: 3,
  UTILITY: 4,
  UNKNOWN: 5,
};

function getPersonalResultBadge(
  match: ParsedMatch,
  myPlayers: PlayerMatchStats[]
): { label: string; className: string } {
  if (myPlayers.length > 0) {
    const allWin = myPlayers.every((p) => p.win);
    const allLose = myPlayers.every((p) => !p.win);
    if (allWin) {
      return { label: '승리', className: 'bg-sky-500/20 text-sky-300' };
    }
    if (allLose) {
      return { label: '패배', className: 'bg-rose-500/20 text-rose-300' };
    }
    return { label: '계정 중복', className: 'bg-amber-500/20 text-amber-300' };
  }
  if (match.myPlayerKeyOverride === NO_MY_ACCOUNT_OVERRIDE) {
    return { label: '제외됨', className: 'bg-slate-800 text-slate-400' };
  }
  return { label: '미지정', className: 'bg-slate-800 text-slate-400' };
}

export const MatchDetailTab: React.FC<MatchDetailTabProps> = ({
  mode,
  matches,
  inhouseGroups,
  myAccountSet,
  selectedMatchId,
  onSelectMatchId,
  onDeleteMatch,
  onMoveMatch,
  onOverrideMatchAccount,
}) => {
  const champMap = useChampionNameMap();
  const [listQuery, setListQuery] = useState('');
  const [listFilter, setListFilter] = useState<'ALL' | 'FIRST' | 'SECOND'>('ALL');
  const [visibleMatchesCount, setVisibleMatchesCount] = useState(20);

  const filteredMatches = useMemo(() => {
    const q = listQuery.trim().toLowerCase();
    return matches.filter((m) => {
      if (listFilter !== 'ALL') {
        if (mode === 'personal') {
          const myPlayers = resolveMyPlayersInMatch(m, myAccountSet);
          const isWin = myPlayers.length > 0 && myPlayers.every((p) => p.win);
          const isLoss = myPlayers.length > 0 && myPlayers.every((p) => !p.win);
          if (listFilter === 'FIRST' && !isWin) return false;
          if (listFilter === 'SECOND' && !isLoss) return false;
        } else {
          if (listFilter === 'FIRST' && m.winningTeam !== 100) return false;
          if (listFilter === 'SECOND' && m.winningTeam !== 200) return false;
        }
      }
      if (q) {
        if (m.fileName.toLowerCase().includes(q) || m.id.toLowerCase().includes(q)) return true;
        return m.players.some(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.champion.toLowerCase().includes(q) ||
            getChampionKoreanName(p.champion, champMap).toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [matches, listQuery, listFilter, mode, myAccountSet, champMap]);

  const visibleMatches = filteredMatches.slice(0, visibleMatchesCount);
  const remainingMatches = filteredMatches.length - visibleMatches.length;

  const selectedMatch = useMemo(() => {
    return matches.find((m) => m.id === selectedMatchId) ?? matches[0] ?? null;
  }, [matches, selectedMatchId]);

  const metrics = useMemo(
    () => (selectedMatch ? analyzeMatchEfficiency(selectedMatch) : []),
    [selectedMatch]
  );

  const matchups = useMemo(
    () => (selectedMatch ? buildLaneMatchups(selectedMatch, metrics) : []),
    [selectedMatch, metrics]
  );

  if (!selectedMatch) {
    return (
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-10 text-center text-sm text-slate-400">
        표시할 경기가 없습니다. `.rofl` 파일을 추가하거나 샘플 데이터를 불러오세요.
      </div>
    );
  }

  const metricMap = new Map(metrics.map((m) => [`${m.team}:${m.playerKey}`, m]));
  const mvp = metrics.find((m) => m.roleTag === 'MVP');
  const ace = metrics.find((m) => m.roleTag === 'ACE');
  const culprit = metrics.find((m) => m.roleTag === 'CULPRIT');
  const effKing = [...metrics]
    .filter((m) => m.position !== 'UTILITY')
    .sort((a, b) => b.dmgPer1kGold - a.dmgPer1kGold)[0];

  const selectedMyPlayers = resolveMyPlayersInMatch(selectedMatch, myAccountSet);
  const selectedPersonalBadge =
    mode === 'personal' ? getPersonalResultBadge(selectedMatch, selectedMyPlayers) : null;
  const bluePlayers = selectedMatch.players
    .filter((p) => p.team === 100)
    .sort((a, b) => POSITION_SORT_RANK[a.position] - POSITION_SORT_RANK[b.position]);
  const redPlayers = selectedMatch.players
    .filter((p) => p.team === 200)
    .sort((a, b) => POSITION_SORT_RANK[a.position] - POSITION_SORT_RANK[b.position]);
  const hasManualAccountOverride = Boolean(selectedMatch.myPlayerKeyOverride);

  const teamComparison = {
    blueKills: bluePlayers.reduce((s, p) => s + p.kills, 0),
    redKills: redPlayers.reduce((s, p) => s + p.kills, 0),
    blueGold: bluePlayers.reduce((s, p) => s + p.goldEarned, 0),
    redGold: redPlayers.reduce((s, p) => s + p.goldEarned, 0),
    blueDmg: bluePlayers.reduce((s, p) => s + p.damageToChampions, 0),
    redDmg: redPlayers.reduce((s, p) => s + p.damageToChampions, 0),
  };

  const renderTeamTable = (team: TeamId) => {
    const isBlue = team === 100;
    const isWin = selectedMatch.winningTeam === team;
    const teamPlayers = isBlue ? bluePlayers : redPlayers;
    const isMyTeam =
      mode === 'personal' &&
      teamPlayers.some((p) => isMyPlayerInMatch(selectedMatch, p.playerKey, myAccountSet));
    const totalKills = teamPlayers.reduce((s, p) => s + p.kills, 0);
    const totalGold = teamPlayers.reduce((s, p) => s + p.goldEarned, 0);
    const maxDmg = Math.max(1, ...selectedMatch.players.map((p) => p.damageToChampions));

    return (
      <div
        className={`rounded-2xl border overflow-hidden ${
          isBlue
            ? 'bg-sky-950/15 border-sky-500/25'
            : 'bg-rose-950/15 border-rose-500/25'
        }`}
      >
        <div className="px-4 py-3 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 bg-slate-950/50">
          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded ${
                isBlue
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'bg-rose-500/20 text-rose-300'
              }`}
            >
              {isBlue ? '블루팀' : '레드팀'}
            </span>
            {isMyTeam && (
              <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/35">
                내 팀
              </span>
            )}
            <span
              className={`text-xs font-bold ${
                isWin ? 'text-emerald-400' : 'text-slate-400'
              }`}
            >
              {mode === 'personal' ? (isWin ? '승리' : '패배') : isWin ? 'VICTORY' : 'DEFEAT'}
            </span>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono text-slate-400">
            <span>총 킬: <strong className="text-white">{totalKills}</strong></span>
            <span>총 골드: <strong className="text-amber-300">{(totalGold / 1000).toFixed(1)}k</strong></span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800/70 text-[11px] text-slate-400 bg-slate-950/30 whitespace-nowrap">
                <th className="py-2.5 px-3">플레이어 / 챔피언</th>
                <th className="py-2.5 px-2.5">KDA</th>
                <th className="py-2.5 px-2.5">CS / 골드</th>
                <th className="py-2.5 px-2.5">챔피언 딜량</th>
                <th className="py-2.5 px-2.5">1k골드당 딜</th>
                <th className="py-2.5 px-2.5">아이템 / 와드</th>
                <th className="py-2.5 px-2.5">시야 / 핑와</th>
                <th className="py-2.5 px-2.5">회색화면</th>
                <th className="py-2.5 px-3">뱃지 &amp; 판정</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {teamPlayers.map((p: PlayerMatchStats) => {
                const m = metricMap.get(`${team}:${p.playerKey}`);
                const dmgPct = (p.damageToChampions / maxDmg) * 100;
                const isMe = isMyPlayerInMatch(selectedMatch, p.playerKey, myAccountSet);
                const isDirectOverride = selectedMatch.myPlayerKeyOverride === p.playerKey;
                return (
                  <tr
                    key={p.playerKey}
                    className={`group transition whitespace-nowrap ${
                      isMe
                        ? 'bg-emerald-500/12 hover:bg-emerald-500/18'
                        : 'hover:bg-slate-800/30'
                    }`}
                  >
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <ChampionIcon champion={p.champion} size="md" />
                        <SpellAndRuneStack
                          summonerSpells={p.summonerSpells}
                          keystoneId={p.keystoneId}
                          primaryRuneStyle={p.primaryRuneStyle}
                          subRuneStyle={p.subRuneStyle}
                          perks={p.perks}
                          statPerks={p.statPerks}
                          size="sm"
                        />
                        <div className="ml-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-semibold">
                              {POSITION_LABELS[p.position]}
                            </span>
                            {isMe && (
                              <span
                                className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-extrabold"
                                title={
                                  isDirectOverride
                                    ? '이 경기에서 직접 지정된 내 계정'
                                    : '전역 내 계정 설정으로 자동 인식'
                                }
                              >
                                {isDirectOverride ? 'ME · 지정' : 'ME'}
                              </span>
                            )}
                            <span className="font-bold text-white">{p.name}</span>
                            {!isMe && (
                              <button
                                type="button"
                                onClick={() => onOverrideMatchAccount(selectedMatch.id, p.playerKey)}
                                className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-[10px] px-1.5 py-0.5 rounded bg-slate-800 hover:bg-emerald-500/20 text-slate-400 hover:text-emerald-300 border border-slate-700 hover:border-emerald-500/40 transition cursor-pointer"
                                title="이 경기에서 이 플레이어를 내 계정(ME)으로 지정"
                              >
                                나로 지정
                              </button>
                            )}
                            {m?.roleTag === 'MVP' && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-extrabold">
                                MVP
                              </span>
                            )}
                            {m?.roleTag === 'ACE' && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/25 text-sky-300 border border-sky-400/40 font-bold">
                                ACE
                              </span>
                            )}
                            {m?.roleTag === 'CULPRIT' && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-300 border border-rose-500/40 font-bold">
                                🕵️ 범인
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {getChampionKoreanName(p.champion, champMap)} · Lv.{p.level} · 임팩트 {m?.impactScore ?? 50}점
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5 font-mono">
                      <div className="font-semibold text-white">
                        {p.kills}/{p.deaths}/{p.assists}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {formatKda(p.kills, p.deaths, p.assists)} · KP {(m?.killParticipation ?? 0).toFixed(0)}%
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5 font-mono">
                      <div className="text-slate-200">{p.cs} CS</div>
                      <div className="text-[11px] text-amber-300/90">
                        {(p.goldEarned / 1000).toFixed(1)}k ({(m?.goldShare ?? 0).toFixed(0)}%)
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5 min-w-[110px]">
                      <div className="font-mono font-semibold text-slate-100">
                        {p.damageToChampions.toLocaleString()}
                      </div>
                      <div className="mt-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isBlue ? 'bg-sky-400' : 'bg-rose-400'
                          }`}
                          style={{ width: `${Math.max(4, dmgPct)}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5 font-mono">
                      <div className="font-bold text-emerald-300">
                        {Math.round(m?.dmgPer1kGold ?? 0).toLocaleString()}
                      </div>
                      <div className="text-[10px] text-slate-500">딜 / 1kG</div>
                    </td>
                    <td className="py-2.5 px-2.5">
                      <ItemIconRow items={p.items} trinket={p.trinket} />
                    </td>
                    <td className="py-2.5 px-2.5 font-mono">
                      <div className="text-slate-200">{p.visionScore}점</div>
                      <div className="text-[11px] text-slate-400">
                        핑와 {p.controlWardsBought}개
                      </div>
                    </td>
                    <td className="py-2.5 px-2.5 font-mono">
                      <div
                        className={`font-semibold ${
                          (m?.deadTimeRatio ?? 0) >= 18 ? 'text-rose-400' : 'text-slate-300'
                        }`}
                      >
                        {(m?.deadTimeRatio ?? 0).toFixed(1)}%
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {formatDuration(p.totalTimeSpentDead)}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1">
                        {(m?.badges ?? []).slice(0, 3).map((b) => (
                          <span
                            key={b.id}
                            title={b.description}
                            className={`text-[10px] px-1.5 py-0.5 rounded border whitespace-nowrap ${
                              b.tone === 'gold'
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                : b.tone === 'positive'
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                  : b.tone === 'roast'
                                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                    : 'bg-slate-800 text-slate-300 border-slate-700'
                            }`}
                          >
                            {b.emoji} {b.label}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Match Selector Sidebar */}
      <div className="xl:col-span-3 space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            경기 목록 ({filteredMatches.length}
            {filteredMatches.length !== matches.length ? `/${matches.length}` : ''}판)
          </div>
          <div className="flex items-center gap-1">
            {(['ALL', 'FIRST', 'SECOND'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => {
                  setListFilter(f);
                  setVisibleMatchesCount(20);
                }}
                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold transition cursor-pointer ${
                  listFilter === f
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                    : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                }`}
              >
                {f === 'ALL'
                  ? '전체'
                  : mode === 'personal'
                    ? f === 'FIRST'
                      ? '승리'
                      : '패배'
                    : f === 'FIRST'
                      ? '블루'
                      : '레드'}
              </button>
            ))}
          </div>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={listQuery}
            onChange={(e) => {
              setListQuery(e.target.value);
              setVisibleMatchesCount(20);
            }}
            placeholder="플레이어 · 챔피언 검색..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
          {filteredMatches.length === 0 ? (
            <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-6 text-center text-xs text-slate-500">
              검색 결과가 없습니다.
            </div>
          ) : (
            <>
              {visibleMatches.map((m) => {
            const isSelected = m.id === selectedMatch.id;
            const dateStr = new Date(m.playedAt).toLocaleDateString('ko-KR', {
              month: 'short',
              day: 'numeric',
            });
            const myPlayers = resolveMyPlayersInMatch(m, myAccountSet);
            const resultBadge =
              mode === 'personal'
                ? getPersonalResultBadge(m, myPlayers)
                : {
                    label: m.winningTeam === 100 ? '블루팀 승' : '레드팀 승',
                    className:
                      m.winningTeam === 100
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'bg-rose-500/20 text-rose-300',
                  };
            const isManualOverride =
              Boolean(m.myPlayerKeyOverride) &&
              m.myPlayerKeyOverride !== NO_MY_ACCOUNT_OVERRIDE;
            return (
              <div
                key={m.id}
                onClick={() => onSelectMatchId(m.id)}
                className={`rounded-xl border p-3 cursor-pointer transition ${
                  isSelected
                    ? 'bg-slate-800/90 border-amber-500/60 shadow-md shadow-amber-500/10'
                    : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${resultBadge.className}`}>
                    {resultBadge.label}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-slate-400 font-mono">
                      {formatDuration(m.gameDurationSec)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteMatch(m.id);
                      }}
                      className="p-1 rounded hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 transition cursor-pointer"
                      title="이 경기 삭제"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="mt-2 flex items-center gap-1.5 min-w-0">
                  {myPlayers.length > 0 && (
                    <span className="text-[9px] px-1 py-0.5 rounded bg-emerald-500 text-slate-950 font-extrabold shrink-0">
                      {isManualOverride ? 'ME·지정' : 'ME'}
                    </span>
                  )}
                  <span className="text-xs font-semibold text-slate-200 truncate">
                    {m.fileName}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                  <span>{dateStr}</span>
                  <span>v{m.gameVersion.split('.').slice(0, 2).join('.')}</span>
                </div>
              </div>
            );
              })}
              {remainingMatches > 0 && (
                <button
                  type="button"
                  onClick={() => setVisibleMatchesCount((c) => c + 20)}
                  className="w-full py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-[11px] font-semibold text-slate-300 flex items-center justify-center gap-1 transition cursor-pointer"
                >
                  <ChevronDown className="w-3.5 h-3.5" />
                  더보기 ({remainingMatches}판)
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Match Detail Main Panel */}
      <div className="xl:col-span-9 space-y-5">
        {/* Header Bar */}
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {selectedPersonalBadge && (
                <span
                  className={`text-xs font-extrabold px-2 py-0.5 rounded ${selectedPersonalBadge.className}`}
                >
                  {selectedPersonalBadge.label}
                </span>
              )}
              <h2 className="text-base font-bold text-white">{selectedMatch.fileName}</h2>
              {selectedMatch.isSample && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                  샘플
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              경기 시간 {formatDuration(selectedMatch.gameDurationSec)} · 패치{' '}
              {selectedMatch.gameVersion} · ID: {selectedMatch.id}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                hasManualAccountOverride
                  ? 'bg-emerald-500/15 hover:bg-emerald-500/20 text-emerald-200 border-emerald-500/45'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              }`}
              title="이 경기에서만 내가 플레이한 계정을 직접 지정할 수 있습니다"
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="text-slate-400 text-[11px]">내 계정:</span>
              <select
                value={selectedMatch.myPlayerKeyOverride ?? ''}
                onChange={(e) => {
                  const val = e.target.value;
                  onOverrideMatchAccount(selectedMatch.id, val === '' ? undefined : val);
                }}
                className="bg-transparent text-slate-100 text-xs font-semibold outline-none cursor-pointer max-w-[180px]"
              >
                <option value="" className="bg-slate-900 text-slate-200">
                  자동 (내 계정 설정)
                </option>
                <optgroup label="블루팀" className="bg-slate-900 text-sky-300">
                  {bluePlayers.map((p) => (
                    <option
                      key={`blue-${p.playerKey}`}
                      value={p.playerKey}
                      className="bg-slate-900 text-slate-100"
                    >
                      [{POSITION_LABELS[p.position]}] {p.name} ({getChampionKoreanName(p.champion, champMap)})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="레드팀" className="bg-slate-900 text-rose-300">
                  {redPlayers.map((p) => (
                    <option
                      key={`red-${p.playerKey}`}
                      value={p.playerKey}
                      className="bg-slate-900 text-slate-100"
                    >
                      [{POSITION_LABELS[p.position]}] {p.name} ({getChampionKoreanName(p.champion, champMap)})
                    </option>
                  ))}
                </optgroup>
                <option value={NO_MY_ACCOUNT_OVERRIDE} className="bg-slate-900 text-slate-400">
                  내 계정 없음 (제외)
                </option>
              </select>
            </label>
            <label
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
              title="이 경기를 다른 내전 세션이나 개인 전적 칸으로 이동"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="text-slate-400 text-[11px]">소속:</span>
              <select
                value={
                  selectedMatch.category === 'personal'
                    ? 'personal'
                    : `inhouse:${resolveMatchGroupId(selectedMatch, inhouseGroups)}`
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'personal') {
                    onMoveMatch(selectedMatch.id, { category: 'personal' });
                  } else if (val.startsWith('inhouse:')) {
                    onMoveMatch(selectedMatch.id, {
                      category: 'inhouse',
                      inhouseGroupId: val.slice('inhouse:'.length),
                    });
                  }
                }}
                className="bg-transparent text-slate-100 text-xs font-semibold outline-none cursor-pointer"
              >
                {inhouseGroups.map((g) => (
                  <option key={g.id} value={`inhouse:${g.id}`} className="bg-slate-900 text-slate-100">
                    {g.name}
                  </option>
                ))}
                <option value="personal" className="bg-slate-900 text-emerald-300">
                  개인 전적
                </option>
              </select>
            </label>
          </div>
        </div>

        {/* 4 Highlight Awards (MVP / ACE / 범인 / 가성비 1위) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {mvp && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300 whitespace-nowrap">
                <Trophy className="w-3.5 h-3.5 shrink-0" /> 경기 MVP
              </div>
              <div className="mt-2 flex items-center gap-2.5">
                <ChampionIcon champion={mvp.champion} size="sm" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{mvp.name}</div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {getChampionKoreanName(mvp.champion, champMap)} · {mvp.impactScore}점
                  </div>
                </div>
              </div>
            </div>
          )}
          {ace && (
            <div className="rounded-xl bg-sky-500/10 border border-sky-500/30 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-300 whitespace-nowrap">
                <Star className="w-3.5 h-3.5 shrink-0" /> 패배팀 ACE (통나무)
              </div>
              <div className="mt-2 flex items-center gap-2.5">
                <ChampionIcon champion={ace.champion} size="sm" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{ace.name}</div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {getChampionKoreanName(ace.champion, champMap)} · {ace.impactScore}점
                  </div>
                </div>
              </div>
            </div>
          )}
          {culprit && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-300 whitespace-nowrap">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" /> 오늘의 범인
              </div>
              <div className="mt-2 flex items-center gap-2.5">
                <ChampionIcon champion={culprit.champion} size="sm" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{culprit.name}</div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {getChampionKoreanName(culprit.champion, champMap)} · {culprit.impactScore}점
                  </div>
                </div>
              </div>
            </div>
          )}
          {effKing && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 whitespace-nowrap">
                <Flame className="w-3.5 h-3.5 shrink-0" /> 가성비 1위
              </div>
              <div className="mt-2 flex items-center gap-2.5">
                <ChampionIcon champion={effKing.champion} size="sm" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{effKing.name}</div>
                  <div className="text-[11px] text-slate-400 truncate">
                    {Math.round(effKing.dmgPer1kGold).toLocaleString()} 딜/1kG
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Lane Matchup 1:1 Comparison */}
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4">
          <div className="flex items-center gap-2 mb-3">
            <Swords className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-bold text-white">맞라이너 1:1 성적표 (라인 차이)</h3>
          </div>
          <div className="space-y-2 overflow-x-auto">
            {matchups.map((lu) => (
              <div
                key={lu.position}
                className="min-w-[540px] grid grid-cols-12 items-center gap-2 rounded-xl bg-slate-950/60 border border-slate-800/80 px-3 py-2 text-xs"
              >
                {/* Blue side */}
                <div className="col-span-5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <ChampionIcon champion={lu.blue.champion} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-sky-300 truncate">{lu.blue.name}</span>
                        {lu.winner === 'blue' && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-bold shrink-0 whitespace-nowrap">
                            우세
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 whitespace-nowrap">
                        {lu.blue.kills}/{lu.blue.deaths}/{lu.blue.assists} ·{' '}
                        {Math.round(lu.blueMetrics.dmgPer1kGold)}/1kG
                      </div>
                    </div>
                  </div>
                  <div className="font-mono font-bold text-sky-300 shrink-0">
                    {lu.blueMetrics.impactScore}
                  </div>
                </div>

                {/* Center Position + Diff */}
                <div className="col-span-2 text-center whitespace-nowrap">
                  <div className="text-[11px] font-bold text-amber-300">
                    {POSITION_LABELS[lu.position]}
                  </div>
                  <div className="text-[10px] font-mono text-slate-500">
                    {lu.goldDiff >= 0 ? `+${(lu.goldDiff / 1000).toFixed(1)}kG` : `${(lu.goldDiff / 1000).toFixed(1)}kG`}
                  </div>
                </div>

                {/* Red side */}
                <div className="col-span-5 flex items-center justify-between gap-2 flex-row-reverse text-right">
                  <div className="flex items-center flex-row-reverse gap-2 min-w-0">
                    <ChampionIcon champion={lu.red.champion} size="sm" />
                    <div className="min-w-0">
                      <div className="flex items-center justify-end gap-1.5">
                        {lu.winner === 'red' && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold shrink-0 whitespace-nowrap">
                            우세
                          </span>
                        )}
                        <span className="font-bold text-rose-300 truncate">{lu.red.name}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 whitespace-nowrap">
                        {lu.red.kills}/{lu.red.deaths}/{lu.red.assists} ·{' '}
                        {Math.round(lu.redMetrics.dmgPer1kGold)}/1kG
                      </div>
                    </div>
                  </div>
                  <div className="font-mono font-bold text-rose-300 shrink-0">
                    {lu.redMetrics.impactScore}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Team Total Comparison Bar (Kills / Gold / Damage) */}
        <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              label: '총 킬',
              blue: teamComparison.blueKills,
              red: teamComparison.redKills,
              format: (v: number) => `${v}`,
            },
            {
              label: '총 골드',
              blue: teamComparison.blueGold,
              red: teamComparison.redGold,
              format: (v: number) => `${(v / 1000).toFixed(1)}k`,
            },
            {
              label: '총 챔피언 딜량',
              blue: teamComparison.blueDmg,
              red: teamComparison.redDmg,
              format: (v: number) => `${(v / 1000).toFixed(1)}k`,
            },
          ].map((stat) => {
            const sum = Math.max(1, stat.blue + stat.red);
            const bluePct = (stat.blue / sum) * 100;
            return (
              <div key={stat.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="font-bold text-sky-300">{stat.format(stat.blue)}</span>
                  <span className="text-[11px] font-sans font-semibold text-slate-400">
                    {stat.label}
                  </span>
                  <span className="font-bold text-rose-300">{stat.format(stat.red)}</span>
                </div>
                <div className="h-2 rounded-full bg-rose-500/45 overflow-hidden flex">
                  <div
                    className="h-full bg-sky-400 transition-all"
                    style={{ width: `${bluePct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Team Scoreboards */}
        <div className="space-y-4">
          {renderTeamTable(100)}
          {renderTeamTable(200)}
        </div>
      </div>
    </div>
  );
};
