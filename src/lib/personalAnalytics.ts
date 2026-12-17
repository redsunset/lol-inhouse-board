import type {
  ParsedMatch,
  PlayerEfficiencyMetrics,
  PlayerMatchStats,
  Position,
} from '../types/rofl';
import { analyzeMatchEfficiency } from './analytics';
import { resolveMyPlayersInMatch } from './myAccounts';

export interface PersonalMatchEntry {
  match: ParsedMatch;
  me: PlayerMatchStats;
  metrics: PlayerEfficiencyMetrics;
}

export interface AccountBreakdown {
  playerKey: string;
  name: string;
  games: number;
  wins: number;
  winRate: number;
  kda: number;
  avgDmgPer1kGold: number;
}

export interface PositionBreakdown {
  position: Position;
  games: number;
  wins: number;
  winRate: number;
  kda: number;
  avgDmgPer1kGold: number;
}

export interface PersonalChampionStat {
  champion: string;
  games: number;
  wins: number;
  winRate: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  kda: number;
  avgDamage: number;
  avgDmgPer1kGold: number;
  avgEfficiencyRatio: number;
}

export interface PersonalSummary {
  totalGames: number;
  wins: number;
  losses: number;
  winRate: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  kda: number;
  avgDamage: number;
  avgGold: number;
  avgDmgPer1kGold: number;
  avgEfficiencyRatio: number;
  avgDeadTimeRatio: number;
  avgVisionScore: number;
  avgControlWards: number;
  avgImpactScore: number;
  mvpCount: number;
  aceCount: number;
  culpritCount: number;
  recentResults: boolean[];
  accounts: AccountBreakdown[];
  positions: PositionBreakdown[];
  champions: PersonalChampionStat[];
  entries: PersonalMatchEntry[];
}

export function aggregatePersonalStats(
  matches: ParsedMatch[],
  myAccountKeys: Set<string>
): PersonalSummary {
  const sorted = [...matches].sort((a, b) => b.playedAt - a.playedAt);
  const entries: PersonalMatchEntry[] = [];

  for (const match of sorted) {
    const myPlayers = resolveMyPlayersInMatch(match, myAccountKeys);
    if (myPlayers.length === 0) continue;
    const allMetrics = analyzeMatchEfficiency(match);
    const metricMap = new Map(allMetrics.map((m) => [`${m.team}:${m.playerKey}`, m]));

    for (const me of myPlayers) {
      const m = metricMap.get(`${me.team}:${me.playerKey}`);
      if (m) {
        entries.push({ match, me, metrics: m });
      }
    }
  }

  if (entries.length === 0) {
    return {
      totalGames: 0,
      wins: 0,
      losses: 0,
      winRate: 0,
      avgKills: 0,
      avgDeaths: 0,
      avgAssists: 0,
      kda: 0,
      avgDamage: 0,
      avgGold: 0,
      avgDmgPer1kGold: 0,
      avgEfficiencyRatio: 1,
      avgDeadTimeRatio: 0,
      avgVisionScore: 0,
      avgControlWards: 0,
      avgImpactScore: 0,
      mvpCount: 0,
      aceCount: 0,
      culpritCount: 0,
      recentResults: [],
      accounts: [],
      positions: [],
      champions: [],
      entries: [],
    };
  }

  let wins = 0;
  let kills = 0;
  let deaths = 0;
  let assists = 0;
  let damage = 0;
  let gold = 0;
  let dmgPer1kSum = 0;
  let effSum = 0;
  let deadRatioSum = 0;
  let visionSum = 0;
  let pinkSum = 0;
  let impactSum = 0;
  let mvpCount = 0;
  let aceCount = 0;
  let culpritCount = 0;

  const accMap = new Map<
    string,
    { name: string; games: number; wins: number; k: number; d: number; a: number; dmg1k: number }
  >();
  const posMap = new Map<
    Position,
    { games: number; wins: number; k: number; d: number; a: number; dmg1k: number }
  >();
  const champMap = new Map<
    string,
    {
      games: number;
      wins: number;
      k: number;
      d: number;
      a: number;
      dmg: number;
      dmg1k: number;
      eff: number;
    }
  >();

  for (const { me, metrics } of entries) {
    if (me.win) wins++;
    kills += me.kills;
    deaths += me.deaths;
    assists += me.assists;
    damage += me.damageToChampions;
    gold += me.goldEarned;
    dmgPer1kSum += metrics.dmgPer1kGold;
    effSum += metrics.efficiencyRatio;
    deadRatioSum += metrics.deadTimeRatio;
    visionSum += me.visionScore;
    pinkSum += me.controlWardsBought;
    impactSum += metrics.impactScore;
    if (metrics.roleTag === 'MVP') mvpCount++;
    if (metrics.roleTag === 'ACE') aceCount++;
    if (metrics.roleTag === 'CULPRIT') culpritCount++;

    const ac = accMap.get(me.playerKey) ?? {
      name: me.name,
      games: 0,
      wins: 0,
      k: 0,
      d: 0,
      a: 0,
      dmg1k: 0,
    };
    ac.name = me.name;
    ac.games++;
    if (me.win) ac.wins++;
    ac.k += me.kills;
    ac.d += me.deaths;
    ac.a += me.assists;
    ac.dmg1k += metrics.dmgPer1kGold;
    accMap.set(me.playerKey, ac);

    const ps = posMap.get(me.position) ?? { games: 0, wins: 0, k: 0, d: 0, a: 0, dmg1k: 0 };
    ps.games++;
    if (me.win) ps.wins++;
    ps.k += me.kills;
    ps.d += me.deaths;
    ps.a += me.assists;
    ps.dmg1k += metrics.dmgPer1kGold;
    posMap.set(me.position, ps);

    const ch = champMap.get(me.champion) ?? {
      games: 0,
      wins: 0,
      k: 0,
      d: 0,
      a: 0,
      dmg: 0,
      dmg1k: 0,
      eff: 0,
    };
    ch.games++;
    if (me.win) ch.wins++;
    ch.k += me.kills;
    ch.d += me.deaths;
    ch.a += me.assists;
    ch.dmg += me.damageToChampions;
    ch.dmg1k += metrics.dmgPer1kGold;
    ch.eff += metrics.efficiencyRatio;
    champMap.set(me.champion, ch);
  }

  const totalGames = entries.length;
  const accounts: AccountBreakdown[] = [...accMap.entries()]
    .map(([playerKey, v]) => ({
      playerKey,
      name: v.name,
      games: v.games,
      wins: v.wins,
      winRate: (v.wins / v.games) * 100,
      kda: (v.k + v.a) / Math.max(1, v.d),
      avgDmgPer1kGold: v.dmg1k / v.games,
    }))
    .sort((a, b) => b.games - a.games);

  const positions: PositionBreakdown[] = [...posMap.entries()]
    .map(([position, v]) => ({
      position,
      games: v.games,
      wins: v.wins,
      winRate: (v.wins / v.games) * 100,
      kda: (v.k + v.a) / Math.max(1, v.d),
      avgDmgPer1kGold: v.dmg1k / v.games,
    }))
    .sort((a, b) => b.games - a.games);

  const champions: PersonalChampionStat[] = [...champMap.entries()]
    .map(([champion, v]) => ({
      champion,
      games: v.games,
      wins: v.wins,
      winRate: (v.wins / v.games) * 100,
      avgKills: v.k / v.games,
      avgDeaths: v.d / v.games,
      avgAssists: v.a / v.games,
      kda: (v.k + v.a) / Math.max(1, v.d),
      avgDamage: v.dmg / v.games,
      avgDmgPer1kGold: v.dmg1k / v.games,
      avgEfficiencyRatio: v.eff / v.games,
    }))
    .sort((a, b) => b.games - a.games || b.winRate - a.winRate);

  return {
    totalGames,
    wins,
    losses: totalGames - wins,
    winRate: (wins / totalGames) * 100,
    avgKills: kills / totalGames,
    avgDeaths: deaths / totalGames,
    avgAssists: assists / totalGames,
    kda: (kills + assists) / Math.max(1, deaths),
    avgDamage: damage / totalGames,
    avgGold: gold / totalGames,
    avgDmgPer1kGold: dmgPer1kSum / totalGames,
    avgEfficiencyRatio: effSum / totalGames,
    avgDeadTimeRatio: deadRatioSum / totalGames,
    avgVisionScore: visionSum / totalGames,
    avgControlWards: pinkSum / totalGames,
    avgImpactScore: impactSum / totalGames,
    mvpCount,
    aceCount,
    culpritCount,
    recentResults: entries.slice(0, 10).map((e) => e.me.win),
    accounts,
    positions,
    champions,
    entries,
  };
}
