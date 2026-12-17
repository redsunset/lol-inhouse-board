import type {
  ChampionAggregate,
  FunBadge,
  LaneMatchup,
  PairRelation,
  ParsedMatch,
  PlayerAggregate,
  PlayerEfficiencyMetrics,
  PlayerMatchStats,
  Position,
  TeamId,
} from '../types/rofl';

const POSITION_ORDER: Position[] = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY', 'UNKNOWN'];

export const POSITION_LABELS: Record<Position, string> = {
  TOP: '탑',
  JUNGLE: '정글',
  MIDDLE: '미드',
  BOTTOM: '원딜',
  UTILITY: '서폿',
  UNKNOWN: '기타',
};

export function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}분 ${String(s).padStart(2, '0')}초`;
}

export function formatKda(kills: number, deaths: number, assists: number): string {
  if (deaths === 0) return 'Perfect';
  return ((kills + assists) / deaths).toFixed(2);
}

/**
 * 단일 경기의 플레이어별 효율(가성비), 임팩트 점수, MVP/ACE/범인, 재미 뱃지 산출
 */
export function analyzeMatchEfficiency(match: ParsedMatch): PlayerEfficiencyMetrics[] {
  const teamTotals: Record<TeamId, { kills: number; dmg: number; gold: number }> = {
    100: { kills: 0, dmg: 0, gold: 0 },
    200: { kills: 0, dmg: 0, gold: 0 },
  };

  for (const p of match.players) {
    teamTotals[p.team].kills += p.kills;
    teamTotals[p.team].dmg += p.damageToChampions;
    teamTotals[p.team].gold += p.goldEarned;
  }

  const maxDmgPer1k = Math.max(
    1,
    ...match.players.map((p) => (p.goldEarned > 0 ? (p.damageToChampions / p.goldEarned) * 1000 : 0))
  );
  const maxVision = Math.max(1, ...match.players.map((p) => p.visionScore));
  const maxTurretDmg = Math.max(1, ...match.players.map((p) => p.damageToTurrets));
  const maxTank = Math.max(1, ...match.players.map((p) => p.damageTaken + p.damageMitigated));
  const maxDeadTime = Math.max(1, ...match.players.map((p) => p.totalTimeSpentDead));

  const metrics: PlayerEfficiencyMetrics[] = match.players.map((p) => {
    const t = teamTotals[p.team];
    const dmgPer1kGold = p.goldEarned > 0 ? (p.damageToChampions / p.goldEarned) * 1000 : 0;
    const damageShare = t.dmg > 0 ? (p.damageToChampions / t.dmg) * 100 : 0;
    const goldShare = t.gold > 0 ? (p.goldEarned / t.gold) * 100 : 20;
    const efficiencyRatio = goldShare > 0 ? damageShare / goldShare : 1;
    const killParticipation = t.kills > 0 ? ((p.kills + p.assists) / t.kills) * 100 : 0;
    const deadTimeRatio =
      match.gameDurationSec > 0 ? (p.totalTimeSpentDead / match.gameDurationSec) * 100 : 0;

    // 포지션 특성을 반영한 종합 임팩트 점수 (0 ~ 100)
    const kdaVal = (p.kills + p.assists) / Math.max(1, p.deaths);
    const kdaScore = Math.min(30, kdaVal * 5.2);
    const kpScore = Math.min(20, killParticipation * 0.28);
    const isSup = p.position === 'UTILITY';

    const effScore = isSup
      ? Math.min(26, (p.visionScore / maxVision) * 18 + Math.min(8, (p.healOnTeammates + p.shieldOnTeammates) / 1000))
      : Math.min(28, efficiencyRatio * 18 + (dmgPer1kGold / maxDmgPer1k) * 8);

    const objScore = Math.min(12, (p.damageToTurrets / maxTurretDmg) * 7 + (p.visionScore / maxVision) * 5);
    const survivalPenalty = Math.min(18, deadTimeRatio * 0.72);
    const winBonus = p.win ? 8 : 0;

    const impactScore = Math.max(
      5,
      Math.min(100, Math.round(kdaScore + kpScore + effScore + objScore + winBonus - survivalPenalty + 12))
    );

    // 재미 / 팩트폭력 뱃지 판정
    const badges: FunBadge[] = [];

    if (!isSup && (dmgPer1kGold >= maxDmgPer1k * 0.99 || efficiencyRatio >= 1.32)) {
      badges.push({
        id: 'efficiency-monster',
        label: '가성비 괴물',
        emoji: '🔥',
        description: `1k골드당 ${Math.round(dmgPer1kGold).toLocaleString()}딜 (효율 ${efficiencyRatio.toFixed(2)}x)`,
        tone: 'gold',
      });
    }

    if (!isSup && goldShare >= 21 && efficiencyRatio <= 0.74) {
      badges.push({
        id: 'gold-sink',
        label: '먹튀 주의보',
        emoji: '💸',
        description: `팀 골드 ${goldShare.toFixed(1)}% 수급 대비 딜 비중 ${damageShare.toFixed(1)}%`,
        tone: 'roast',
      });
    }

    if (deadTimeRatio >= 18 || (p.totalTimeSpentDead === maxDeadTime && deadTimeRatio >= 14)) {
      badges.push({
        id: 'gray-screen',
        label: '회색화면 지박령',
        emoji: '💀',
        description: `전체 경기의 ${deadTimeRatio.toFixed(1)}% (${formatDuration(p.totalTimeSpentDead)}) 동안 사망 상태`,
        tone: 'roast',
      });
    }

    if (p.damageToTurrets === maxTurretDmg && p.damageToTurrets >= 4500) {
      badges.push({
        id: 'turret-destroyer',
        label: '포탑 철거반장',
        emoji: '🏗️',
        description: `포탑 딜량 ${p.damageToTurrets.toLocaleString()} (경기 1위)`,
        tone: 'positive',
      });
    }

    if (p.visionScore === maxVision && p.visionScore >= 35) {
      badges.push({
        id: 'vision-god',
        label: '시야의 신',
        emoji: '👁️',
        description: `시야 점수 ${p.visionScore} / 제어와드 ${p.controlWardsBought}개`,
        tone: 'positive',
      });
    }

    if (match.gameDurationSec >= 1200 && p.controlWardsBought === 0) {
      badges.push({
        id: 'no-pink-ward',
        label: '핑와 알레르기',
        emoji: '🙈',
        description: '20분 이상 경기에서 제어와드 0개 구매',
        tone: 'roast',
      });
    }

    if (p.damageTaken + p.damageMitigated === maxTank && p.damageTaken + p.damageMitigated >= 35000) {
      badges.push({
        id: 'human-shield',
        label: '인간 방패',
        emoji: '🛡️',
        description: `총 탱킹(피해+감소) ${Math.round((p.damageTaken + p.damageMitigated) / 1000)}k`,
        tone: 'positive',
      });
    }

    if (killParticipation >= 74 && t.kills >= 12) {
      badges.push({
        id: 'teamfight-carry',
        label: '한타 개근상',
        emoji: '🎯',
        description: `킬 관여율 ${killParticipation.toFixed(0)}%`,
        tone: 'positive',
      });
    }

    if (p.enemyMissingPings >= 15) {
      badges.push({
        id: 'mia-ping-master',
        label: '미아핑 장인',
        emoji: '❓',
        description: `물음표 핑 ${p.enemyMissingPings}회 발사`,
        tone: 'neutral',
      });
    }

    if (p.pentaKills > 0) {
      badges.push({
        id: 'penta',
        label: '펜타킬!',
        emoji: '👑',
        description: `펜타킬 ${p.pentaKills}회 달성`,
        tone: 'gold',
      });
    }

    return {
      playerKey: p.playerKey,
      name: p.name,
      champion: p.champion,
      team: p.team,
      position: p.position,
      win: p.win,
      dmgPer1kGold,
      damageShare,
      goldShare,
      efficiencyRatio,
      killParticipation,
      deadTimeRatio,
      impactScore,
      badges,
    };
  });

  // MVP (승리팀 최고점), ACE (패배팀 최고점), CULPRIT (패배팀 최저점)
  const winners = metrics.filter((m) => m.win).sort((a, b) => b.impactScore - a.impactScore);
  const losers = metrics.filter((m) => !m.win).sort((a, b) => b.impactScore - a.impactScore);

  if (winners.length > 0) winners[0].roleTag = 'MVP';
  if (losers.length > 0) {
    losers[0].roleTag = 'ACE';
    if (losers.length > 1) {
      losers[losers.length - 1].roleTag = 'CULPRIT';
    }
  }

  return metrics;
}

/**
 * 맞라이너 1:1 비교 데이터 생성
 */
export function buildLaneMatchups(
  match: ParsedMatch,
  metrics: PlayerEfficiencyMetrics[]
): LaneMatchup[] {
  const metricMap = new Map(metrics.map((m) => [`${m.team}:${m.playerKey}`, m]));
  const bluePlayers = match.players.filter((p) => p.team === 100);
  const redPlayers = match.players.filter((p) => p.team === 200);

  const matchups: LaneMatchup[] = [];
  const usedRed = new Set<string>();

  const sortedBlue = [...bluePlayers].sort(
    (a, b) => POSITION_ORDER.indexOf(a.position) - POSITION_ORDER.indexOf(b.position)
  );

  for (const bp of sortedBlue) {
    let rp: PlayerMatchStats | undefined = redPlayers.find(
      (r) => r.position === bp.position && !usedRed.has(r.playerKey)
    );
    if (!rp) {
      rp = redPlayers.find((r) => !usedRed.has(r.playerKey));
    }
    if (!rp) continue;
    usedRed.add(rp.playerKey);

    const bm = metricMap.get(`100:${bp.playerKey}`);
    const rm = metricMap.get(`200:${rp.playerKey}`);
    if (!bm || !rm) continue;

    const scoreDiff = bm.impactScore - rm.impactScore;
    const winner: 'blue' | 'red' | 'even' =
      scoreDiff >= 5 ? 'blue' : scoreDiff <= -5 ? 'red' : 'even';

    matchups.push({
      position: bp.position,
      blue: bp,
      red: rp,
      blueMetrics: bm,
      redMetrics: rm,
      winner,
      goldDiff: bp.goldEarned - rp.goldEarned,
      dmgDiff: bp.damageToChampions - rp.damageToChampions,
      csDiff: bp.cs - rp.cs,
      visionDiff: bp.visionScore - rp.visionScore,
      scoreDiff,
    });
  }

  return matchups;
}

export interface InhouseSummary {
  totalMatches: number;
  uniquePlayers: number;
  blueWinRate: number;
  avgDurationSec: number;
  players: PlayerAggregate[];
  bestDuos: PairRelation[];
  worstDuos: PairRelation[];
  nemesisPairs: PairRelation[];
  champions: ChampionAggregate[];
  efficiencyLeaders: PlayerAggregate[];
  grayScreenLeaders: PlayerAggregate[];
}

/**
 * 전체 내전 리플레이 목록을 종합 집계 (ELO, 시너지, 천적, 가성비, 챔피언)
 */
export function aggregateInhouseStats(matches: ParsedMatch[]): InhouseSummary {
  if (matches.length === 0) {
    return {
      totalMatches: 0,
      uniquePlayers: 0,
      blueWinRate: 50,
      avgDurationSec: 0,
      players: [],
      bestDuos: [],
      worstDuos: [],
      nemesisPairs: [],
      champions: [],
      efficiencyLeaders: [],
      grayScreenLeaders: [],
    };
  }

  // 시간순 정렬 (ELO 계산을 위해 과거 -> 최신)
  const chronoMatches = [...matches].sort((a, b) => a.playedAt - b.playedAt);

  const eloMap = new Map<string, number>();
  const lastEloDeltaMap = new Map<string, number>();

  interface PlayerAcc {
    playerKey: string;
    name: string;
    tagLine: string;
    games: number;
    wins: number;
    kills: number;
    deaths: number;
    assists: number;
    damage: number;
    gold: number;
    dmgPer1kSum: number;
    effRatioSum: number;
    deadRatioSum: number;
    vision: number;
    controlWards: number;
    turretDmg: number;
    impactSum: number;
    mvpCount: number;
    culpritCount: number;
    positions: Map<Position, number>;
    champions: Map<string, { games: number; wins: number; kills: number; deaths: number; assists: number }>;
    recentResults: boolean[];
  }

  const playerMap = new Map<string, PlayerAcc>();
  const duoMap = new Map<string, PairRelation>();
  const vsMap = new Map<string, PairRelation>();

  interface ChampAcc {
    champion: string;
    games: number;
    wins: number;
    kills: number;
    deaths: number;
    assists: number;
    damage: number;
    dmgPer1kSum: number;
    byPlayer: Map<string, { name: string; games: number; wins: number }>;
  }
  const champMap = new Map<string, ChampAcc>();

  let blueWins = 0;
  let durationSum = 0;

  for (const match of chronoMatches) {
    if (match.winningTeam === 100) blueWins++;
    durationSum += match.gameDurationSec;

    const metrics = analyzeMatchEfficiency(match);
    const metricByKey = new Map(metrics.map((m) => [`${m.team}:${m.playerKey}`, m]));

    // 팀 평균 ELO 계산
    const blueTeam = match.players.filter((p) => p.team === 100);
    const redTeam = match.players.filter((p) => p.team === 200);
    const avgElo = (list: PlayerMatchStats[]) =>
      list.length === 0
        ? 1200
        : list.reduce((s, p) => s + (eloMap.get(p.playerKey) ?? 1200), 0) / list.length;

    const blueAvgElo = avgElo(blueTeam);
    const redAvgElo = avgElo(redTeam);
    const expectedBlue = 1 / (1 + Math.pow(10, (redAvgElo - blueAvgElo) / 400));
    const K = 32;

    for (const p of match.players) {
      const m = metricByKey.get(`${p.team}:${p.playerKey}`);
      const prevElo = eloMap.get(p.playerKey) ?? 1200;
      const expected = p.team === 100 ? expectedBlue : 1 - expectedBlue;
      const actual = p.win ? 1 : 0;
      let delta = Math.round(K * (actual - expected));
      if (m?.roleTag === 'MVP') delta += 4;
      if (m?.roleTag === 'CULPRIT') delta -= 3;
      eloMap.set(p.playerKey, prevElo + delta);
      lastEloDeltaMap.set(p.playerKey, delta);

      let acc = playerMap.get(p.playerKey);
      if (!acc) {
        acc = {
          playerKey: p.playerKey,
          name: p.name,
          tagLine: p.tagLine,
          games: 0,
          wins: 0,
          kills: 0,
          deaths: 0,
          assists: 0,
          damage: 0,
          gold: 0,
          dmgPer1kSum: 0,
          effRatioSum: 0,
          deadRatioSum: 0,
          vision: 0,
          controlWards: 0,
          turretDmg: 0,
          impactSum: 0,
          mvpCount: 0,
          culpritCount: 0,
          positions: new Map(),
          champions: new Map(),
          recentResults: [],
        };
        playerMap.set(p.playerKey, acc);
      }

      acc.name = p.name;
      if (p.tagLine) acc.tagLine = p.tagLine;
      acc.games += 1;
      if (p.win) acc.wins += 1;
      acc.kills += p.kills;
      acc.deaths += p.deaths;
      acc.assists += p.assists;
      acc.damage += p.damageToChampions;
      acc.gold += p.goldEarned;
      acc.dmgPer1kSum += m?.dmgPer1kGold ?? 0;
      acc.effRatioSum += m?.efficiencyRatio ?? 1;
      acc.deadRatioSum += m?.deadTimeRatio ?? 0;
      acc.vision += p.visionScore;
      acc.controlWards += p.controlWardsBought;
      acc.turretDmg += p.damageToTurrets;
      acc.impactSum += m?.impactScore ?? 50;
      if (m?.roleTag === 'MVP') acc.mvpCount += 1;
      if (m?.roleTag === 'CULPRIT') acc.culpritCount += 1;
      acc.positions.set(p.position, (acc.positions.get(p.position) ?? 0) + 1);
      acc.recentResults.push(p.win);

      const cStat = acc.champions.get(p.champion) ?? {
        games: 0,
        wins: 0,
        kills: 0,
        deaths: 0,
        assists: 0,
      };
      cStat.games += 1;
      if (p.win) cStat.wins += 1;
      cStat.kills += p.kills;
      cStat.deaths += p.deaths;
      cStat.assists += p.assists;
      acc.champions.set(p.champion, cStat);

      // 챔피언 전체 통계
      let ca = champMap.get(p.champion);
      if (!ca) {
        ca = {
          champion: p.champion,
          games: 0,
          wins: 0,
          kills: 0,
          deaths: 0,
          assists: 0,
          damage: 0,
          dmgPer1kSum: 0,
          byPlayer: new Map(),
        };
        champMap.set(p.champion, ca);
      }
      ca.games += 1;
      if (p.win) ca.wins += 1;
      ca.kills += p.kills;
      ca.deaths += p.deaths;
      ca.assists += p.assists;
      ca.damage += p.damageToChampions;
      ca.dmgPer1kSum += m?.dmgPer1kGold ?? 0;
      const cp = ca.byPlayer.get(p.playerKey) ?? { name: p.name, games: 0, wins: 0 };
      cp.games += 1;
      if (p.win) cp.wins += 1;
      ca.byPlayer.set(p.playerKey, cp);
    }

    // 듀오 시너지 집계 (같은 팀 쌍)
    for (const teamPlayers of [blueTeam, redTeam]) {
      for (let i = 0; i < teamPlayers.length; i++) {
        for (let j = i + 1; j < teamPlayers.length; j++) {
          const [a, b] =
            teamPlayers[i].playerKey < teamPlayers[j].playerKey
              ? [teamPlayers[i], teamPlayers[j]]
              : [teamPlayers[j], teamPlayers[i]];
          const key = `${a.playerKey}::${b.playerKey}`;
          const existing = duoMap.get(key) ?? {
            playerAKey: a.playerKey,
            playerAName: a.name,
            playerBKey: b.playerKey,
            playerBName: b.name,
            games: 0,
            wins: 0,
            winRate: 0,
          };
          existing.games += 1;
          if (a.win) existing.wins += 1;
          existing.winRate = (existing.wins / existing.games) * 100;
          duoMap.set(key, existing);
        }
      }
    }

    // 천적 상성 집계 (상대 팀 쌍: A가 B를 상대로 이긴 전적)
    for (const bp of blueTeam) {
      for (const rp of redTeam) {
        // 양방향 기록
        const pairs: [PlayerMatchStats, PlayerMatchStats][] = [
          [bp, rp],
          [rp, bp],
        ];
        for (const [a, b] of pairs) {
          const key = `${a.playerKey}>>${b.playerKey}`;
          const existing = vsMap.get(key) ?? {
            playerAKey: a.playerKey,
            playerAName: a.name,
            playerBKey: b.playerKey,
            playerBName: b.name,
            games: 0,
            wins: 0,
            winRate: 0,
          };
          existing.games += 1;
          if (a.win) existing.wins += 1;
          existing.winRate = (existing.wins / existing.games) * 100;
          vsMap.set(key, existing);
        }
      }
    }
  }

  const players: PlayerAggregate[] = [...playerMap.values()]
    .map((acc) => {
      const kda = (acc.kills + acc.assists) / Math.max(1, acc.deaths);
      const favoritePositions = [...acc.positions.entries()]
        .map(([position, count]) => ({ position, count }))
        .sort((a, b) => b.count - a.count);

      const topChampions = [...acc.champions.entries()]
        .map(([champion, s]) => ({
          champion,
          games: s.games,
          wins: s.wins,
          winRate: (s.wins / s.games) * 100,
          kda: (s.kills + s.assists) / Math.max(1, s.deaths),
        }))
        .sort((a, b) => b.games - a.games || b.winRate - a.winRate)
        .slice(0, 4);

      return {
        playerKey: acc.playerKey,
        name: acc.name,
        tagLine: acc.tagLine,
        games: acc.games,
        wins: acc.wins,
        losses: acc.games - acc.wins,
        winRate: (acc.wins / acc.games) * 100,
        elo: eloMap.get(acc.playerKey) ?? 1200,
        eloDeltaLast: lastEloDeltaMap.get(acc.playerKey) ?? 0,
        avgKills: acc.kills / acc.games,
        avgDeaths: acc.deaths / acc.games,
        avgAssists: acc.assists / acc.games,
        kda,
        avgDamage: acc.damage / acc.games,
        avgGold: acc.gold / acc.games,
        avgDmgPer1kGold: acc.dmgPer1kSum / acc.games,
        avgEfficiencyRatio: acc.effRatioSum / acc.games,
        avgDeadTimeRatio: acc.deadRatioSum / acc.games,
        avgVisionScore: acc.vision / acc.games,
        avgControlWards: acc.controlWards / acc.games,
        avgTurretDamage: acc.turretDmg / acc.games,
        avgImpactScore: acc.impactSum / acc.games,
        mvpCount: acc.mvpCount,
        culpritCount: acc.culpritCount,
        favoritePositions,
        topChampions,
        recentResults: acc.recentResults.slice(-5),
      };
    })
    .sort((a, b) => b.elo - a.elo || b.winRate - a.winRate);

  const minPairGames = matches.length >= 4 ? 2 : 1;
  const qualifiedDuos = [...duoMap.values()].filter((d) => d.games >= minPairGames);
  const bestDuos = [...qualifiedDuos]
    .sort((a, b) => b.winRate - a.winRate || b.games - a.games)
    .slice(0, 6);
  const worstDuos = [...qualifiedDuos]
    .sort((a, b) => a.winRate - b.winRate || b.games - a.games)
    .slice(0, 6);

  // 천적: A가 B에게 강하게 압도하는 (승률 높은) 매치업 (중복 방향 제거)
  const nemesisPairs = [...vsMap.values()]
    .filter((v) => v.games >= minPairGames && v.winRate >= 65)
    .sort((a, b) => b.winRate - a.winRate || b.games - a.games)
    .slice(0, 8);

  const champions: ChampionAggregate[] = [...champMap.values()]
    .map((ca) => {
      const top = [...ca.byPlayer.values()].sort(
        (a, b) => b.wins - a.wins || b.games - a.games
      )[0];
      return {
        champion: ca.champion,
        games: ca.games,
        wins: ca.wins,
        winRate: (ca.wins / ca.games) * 100,
        avgKills: ca.kills / ca.games,
        avgDeaths: ca.deaths / ca.games,
        avgAssists: ca.assists / ca.games,
        kda: (ca.kills + ca.assists) / Math.max(1, ca.deaths),
        avgDmgPer1kGold: ca.dmgPer1kSum / ca.games,
        avgDamage: ca.damage / ca.games,
        topPlayer: top
          ? { name: top.name, games: top.games, wins: top.wins, winRate: (top.wins / top.games) * 100 }
          : null,
      };
    })
    .sort((a, b) => b.games - a.games || b.winRate - a.winRate);

  const efficiencyLeaders = [...players]
    .filter((p) => p.favoritePositions[0]?.position !== 'UTILITY')
    .sort((a, b) => b.avgDmgPer1kGold - a.avgDmgPer1kGold);

  const grayScreenLeaders = [...players].sort((a, b) => b.avgDeadTimeRatio - a.avgDeadTimeRatio);

  return {
    totalMatches: matches.length,
    uniquePlayers: players.length,
    blueWinRate: (blueWins / matches.length) * 100,
    avgDurationSec: Math.round(durationSum / matches.length),
    players,
    bestDuos,
    worstDuos,
    nemesisPairs,
    champions,
    efficiencyLeaders,
    grayScreenLeaders,
  };
}
