import type { ParsedMatch, PlayerMatchStats, Position, TeamId } from '../types/rofl';

interface RosterMember {
  name: string;
  tagLine: string;
  mainPos: Position;
  skill: number; // 0.75 ~ 1.25
  champs: Record<Position, string[]>;
}

const ROSTER: RosterMember[] = [
  {
    name: '민수탑신병자',
    tagLine: 'KR1',
    mainPos: 'TOP',
    skill: 1.14,
    champs: {
      TOP: ['Aatrox', 'KSante', 'Jax', 'Gnar'],
      JUNGLE: ['LeeSin', 'JarvanIV'],
      MIDDLE: ['Yone', 'Sylas'],
      BOTTOM: ['Ezreal'],
      UTILITY: ['Thresh'],
      UNKNOWN: ['Aatrox'],
    },
  },
  {
    name: '태훈정글차이',
    tagLine: 'KR1',
    mainPos: 'JUNGLE',
    skill: 1.18,
    champs: {
      TOP: ['Renekton'],
      JUNGLE: ['LeeSin', 'Viego', 'Vi', 'Sejuani'],
      MIDDLE: ['Ahri'],
      BOTTOM: ['Jinx'],
      UTILITY: ['Nautilus'],
      UNKNOWN: ['LeeSin'],
    },
  },
  {
    name: '지우미드오픈',
    tagLine: 'KR1',
    mainPos: 'MIDDLE',
    skill: 1.08,
    champs: {
      TOP: ['Camille'],
      JUNGLE: ['Nidalee'],
      MIDDLE: ['Ahri', 'Orianna', 'Azir', 'Sylas'],
      BOTTOM: ['Kaisa'],
      UTILITY: ['Karma'],
      UNKNOWN: ['Ahri'],
    },
  },
  {
    name: '서연원딜캐리',
    tagLine: 'KR1',
    mainPos: 'BOTTOM',
    skill: 1.2,
    champs: {
      TOP: ['Vayne'],
      JUNGLE: ['Kindred'],
      MIDDLE: ['Tristana'],
      BOTTOM: ['Jinx', 'Kaisa', 'Ezreal', 'Caitlyn'],
      UTILITY: ['Lux'],
      UNKNOWN: ['Jinx'],
    },
  },
  {
    name: '현우핑와요정',
    tagLine: 'KR1',
    mainPos: 'UTILITY',
    skill: 1.06,
    champs: {
      TOP: ['Ornn'],
      JUNGLE: ['Maokai'],
      MIDDLE: ['Galio'],
      BOTTOM: ['Senna'],
      UTILITY: ['Thresh', 'Nautilus', 'Lulu', 'Rakan'],
      UNKNOWN: ['Thresh'],
    },
  },
  {
    name: '준호야스오장인',
    tagLine: 'KR1',
    mainPos: 'TOP',
    skill: 0.88,
    champs: {
      TOP: ['Yasuo', 'Darius', 'Riven', 'Yone'],
      JUNGLE: ['MasterYi'],
      MIDDLE: ['Yasuo', 'Zed'],
      BOTTOM: ['Samira'],
      UTILITY: ['Pyke'],
      UNKNOWN: ['Yasuo'],
    },
  },
  {
    name: '도윤리신원챔',
    tagLine: 'KR1',
    mainPos: 'JUNGLE',
    skill: 0.96,
    champs: {
      TOP: ['Sett'],
      JUNGLE: ['LeeSin', 'Graves', 'Khazix', 'Wukong'],
      MIDDLE: ['Akali'],
      BOTTOM: ['Lucian'],
      UTILITY: ['Bard'],
      UNKNOWN: ['LeeSin'],
    },
  },
  {
    name: '예진아칼리',
    tagLine: 'KR1',
    mainPos: 'MIDDLE',
    skill: 1.12,
    champs: {
      TOP: ['Gwen'],
      JUNGLE: ['Evelynn'],
      MIDDLE: ['Akali', 'LeBlanc', 'Syndra', 'Viktor'],
      BOTTOM: ['Xayah'],
      UTILITY: ['Nami'],
      UNKNOWN: ['Akali'],
    },
  },
  {
    name: '성민CS먹방',
    tagLine: 'KR1',
    mainPos: 'BOTTOM',
    skill: 0.84,
    champs: {
      TOP: ['Nasus'],
      JUNGLE: ['Karthus'],
      MIDDLE: ['Veigar'],
      BOTTOM: ['Jhin', 'Ashe', 'Sivir', 'Varus'],
      UTILITY: ['Senna'],
      UNKNOWN: ['Jhin'],
    },
  },
  {
    name: '다인서폿유저',
    tagLine: 'KR1',
    mainPos: 'UTILITY',
    skill: 1.02,
    champs: {
      TOP: ['Malphite'],
      JUNGLE: ['Amumu'],
      MIDDLE: ['Lux'],
      BOTTOM: ['MissFortune'],
      UTILITY: ['Lulu', 'Nami', 'Braum', 'Leona'],
      UNKNOWN: ['Lulu'],
    },
  },
  {
    name: '재원만능땜빵',
    tagLine: 'KR1',
    mainPos: 'TOP',
    skill: 1.04,
    champs: {
      TOP: ['Ornn', 'Renekton', 'Gnar'],
      JUNGLE: ['JarvanIV', 'Maokai'],
      MIDDLE: ['Galio', 'Viktor'],
      BOTTOM: ['Caitlyn'],
      UTILITY: ['Braum', 'Leona'],
      UNKNOWN: ['Ornn'],
    },
  },
  {
    name: '유진칼바람왕',
    tagLine: 'KR1',
    mainPos: 'MIDDLE',
    skill: 0.95,
    champs: {
      TOP: ['Kennen'],
      JUNGLE: ['Lillia'],
      MIDDLE: ['Lux', 'Hwei', 'Orianna'],
      BOTTOM: ['MissFortune', 'Ashe'],
      UTILITY: ['Karma', 'Milio'],
      UNKNOWN: ['Hwei'],
    },
  },
];

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const SAMPLE_ITEMS_BY_POS: Record<Position, number[][]> = {
  TOP: [
    [3078, 3053, 6333, 3047, 3065, 3026],
    [6692, 3071, 6333, 3111, 3026],
    [3068, 3075, 3065, 3047, 3143, 3084],
  ],
  JUNGLE: [
    [6692, 3071, 3053, 3111, 3026],
    [3078, 3161, 6333, 3047, 3156, 3026],
    [3068, 3084, 3075, 3111],
  ],
  MIDDLE: [
    [6655, 3089, 3157, 3020, 3135, 4645],
    [3040, 3157, 3089, 3020, 3165],
    [3152, 3157, 3089, 3020, 4645],
  ],
  BOTTOM: [
    [3031, 3094, 3036, 3006, 3072, 3026],
    [6672, 3124, 3036, 3006, 3026],
    [3508, 3031, 3036, 3006, 3072],
  ],
  UTILITY: [
    [3190, 3109, 3107, 3111, 2055],
    [3504, 3107, 3222, 3158],
    [3050, 3190, 3075, 3009, 2055],
  ],
  UNKNOWN: [[3078, 3053, 6333, 3047, 3065]],
};

const SAMPLE_TRINKET_BY_POS: Record<Position, number[]> = {
  TOP: [3340, 3364],
  JUNGLE: [3364, 3340],
  MIDDLE: [3363, 3364, 3340],
  BOTTOM: [3363, 3340],
  UTILITY: [3364],
  UNKNOWN: [3340],
};

const SAMPLE_SPELLS_BY_POS: Record<Position, [number, number][]> = {
  TOP: [
    [4, 12],
    [4, 14],
    [6, 12],
  ],
  JUNGLE: [
    [4, 11],
    [6, 11],
  ],
  MIDDLE: [
    [4, 12],
    [4, 14],
  ],
  BOTTOM: [
    [4, 7],
    [4, 21],
    [4, 1],
  ],
  UTILITY: [
    [4, 14],
    [4, 3],
    [4, 7],
  ],
  UNKNOWN: [[4, 12]],
};

const SAMPLE_RUNES_BY_POS: Record<
  Position,
  {
    keystoneId: number;
    primaryRuneStyle: number;
    subRuneStyle: number;
    perks: number[];
    statPerks: number[];
  }[]
> = {
  TOP: [
    {
      keystoneId: 8010,
      primaryRuneStyle: 8000,
      subRuneStyle: 8400,
      perks: [8010, 9111, 9104, 8299, 8444, 8451],
      statPerks: [5005, 5008, 5001],
    },
    {
      keystoneId: 8437,
      primaryRuneStyle: 8400,
      subRuneStyle: 8000,
      perks: [8437, 8446, 8444, 8451, 9111, 9104],
      statPerks: [5005, 5008, 5011],
    },
  ],
  JUNGLE: [
    {
      keystoneId: 8010,
      primaryRuneStyle: 8000,
      subRuneStyle: 8300,
      perks: [8010, 9111, 9104, 8014, 8304, 8347],
      statPerks: [5005, 5008, 5001],
    },
    {
      keystoneId: 8112,
      primaryRuneStyle: 8100,
      subRuneStyle: 8000,
      perks: [8112, 8143, 8138, 8135, 9111, 8014],
      statPerks: [5008, 5008, 5001],
    },
  ],
  MIDDLE: [
    {
      keystoneId: 8112,
      primaryRuneStyle: 8100,
      subRuneStyle: 8200,
      perks: [8112, 8139, 8138, 8106, 8226, 8210],
      statPerks: [5008, 5008, 5011],
    },
    {
      keystoneId: 8214,
      primaryRuneStyle: 8200,
      subRuneStyle: 8300,
      perks: [8214, 8226, 8210, 8237, 8345, 8347],
      statPerks: [5007, 5008, 5001],
    },
    {
      keystoneId: 8229,
      primaryRuneStyle: 8200,
      subRuneStyle: 8000,
      perks: [8229, 8226, 8210, 8237, 8009, 8014],
      statPerks: [5008, 5008, 5001],
    },
  ],
  BOTTOM: [
    {
      keystoneId: 8008,
      primaryRuneStyle: 8000,
      subRuneStyle: 8300,
      perks: [8008, 8009, 9103, 8014, 8304, 8345],
      statPerks: [5005, 5008, 5011],
    },
    {
      keystoneId: 8005,
      primaryRuneStyle: 8000,
      subRuneStyle: 8200,
      perks: [8005, 9111, 9104, 8014, 8233, 8236],
      statPerks: [5005, 5008, 5001],
    },
    {
      keystoneId: 8021,
      primaryRuneStyle: 8000,
      subRuneStyle: 8400,
      perks: [8021, 9111, 9103, 8014, 8473, 8451],
      statPerks: [5005, 5008, 5011],
    },
  ],
  UTILITY: [
    {
      keystoneId: 8439,
      primaryRuneStyle: 8400,
      subRuneStyle: 8300,
      perks: [8439, 8463, 8473, 8242, 8306, 8347],
      statPerks: [5007, 5010, 5011],
    },
    {
      keystoneId: 8465,
      primaryRuneStyle: 8400,
      subRuneStyle: 8200,
      perks: [8465, 8463, 8473, 8453, 8226, 8210],
      statPerks: [5007, 5010, 5011],
    },
    {
      keystoneId: 8214,
      primaryRuneStyle: 8200,
      subRuneStyle: 8400,
      perks: [8214, 8226, 8210, 8237, 8473, 8453],
      statPerks: [5007, 5008, 5011],
    },
  ],
  UNKNOWN: [
    {
      keystoneId: 8010,
      primaryRuneStyle: 8000,
      subRuneStyle: 8400,
      perks: [8010, 9111, 9104, 8299, 8444, 8451],
      statPerks: [5005, 5008, 5001],
    },
  ],
};

const POSITIONS: Position[] = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];

interface MatchBlueprint {
  id: string;
  daysAgo: number;
  durationSec: number;
  blueIndices: number[];
  redIndices: number[];
  winningTeam: TeamId;
  seed: number;
}

const BLUEPRINTS: MatchBlueprint[] = [
  {
    id: 'SAMPLE-INHOUSE-01',
    daysAgo: 12,
    durationSec: 1940,
    blueIndices: [0, 1, 2, 3, 4],
    redIndices: [5, 6, 7, 8, 9],
    winningTeam: 100,
    seed: 101,
  },
  {
    id: 'SAMPLE-INHOUSE-02',
    daysAgo: 10,
    durationSec: 2185,
    blueIndices: [5, 1, 7, 8, 4],
    redIndices: [0, 6, 2, 3, 9],
    winningTeam: 200,
    seed: 202,
  },
  {
    id: 'SAMPLE-INHOUSE-03',
    daysAgo: 9,
    durationSec: 1680,
    blueIndices: [10, 1, 7, 3, 9],
    redIndices: [0, 6, 11, 8, 4],
    winningTeam: 100,
    seed: 303,
  },
  {
    id: 'SAMPLE-INHOUSE-04',
    daysAgo: 7,
    durationSec: 2410,
    blueIndices: [0, 6, 7, 8, 9],
    redIndices: [5, 1, 2, 3, 4],
    winningTeam: 200,
    seed: 404,
  },
  {
    id: 'SAMPLE-INHOUSE-05',
    daysAgo: 5,
    durationSec: 1815,
    blueIndices: [5, 10, 2, 3, 4],
    redIndices: [0, 1, 11, 8, 9],
    winningTeam: 100,
    seed: 505,
  },
  {
    id: 'SAMPLE-INHOUSE-06',
    daysAgo: 4,
    durationSec: 2050,
    blueIndices: [0, 1, 11, 8, 4],
    redIndices: [10, 6, 7, 3, 9],
    winningTeam: 200,
    seed: 606,
  },
  {
    id: 'SAMPLE-INHOUSE-07',
    daysAgo: 2,
    durationSec: 1750,
    blueIndices: [10, 1, 2, 3, 9],
    redIndices: [5, 6, 7, 8, 4],
    winningTeam: 100,
    seed: 707,
  },
  {
    id: 'SAMPLE-INHOUSE-08',
    daysAgo: 1,
    durationSec: 2290,
    blueIndices: [0, 6, 7, 3, 4],
    redIndices: [5, 1, 2, 8, 9],
    winningTeam: 100,
    seed: 808,
  },
];

function createPlayerStats(
  member: RosterMember,
  position: Position,
  team: TeamId,
  win: boolean,
  durationSec: number,
  rand: () => number
): PlayerMatchStats {
  const mins = durationSec / 60;
  const champPool = member.champs[position] || member.champs.UNKNOWN;
  const champion = champPool[Math.floor(rand() * champPool.length)];

  const isSup = position === 'UTILITY';
  const isJgl = position === 'JUNGLE';
  const isCarry = position === 'BOTTOM' || position === 'MIDDLE';

  // 퍼포먼스 계수 (승리 + 개인 실력 + 랜덤)
  const perf = (win ? 1.18 : 0.84) * member.skill * (0.78 + rand() * 0.44);

  const kills = isSup
    ? Math.max(0, Math.round(perf * (1.2 + rand() * 2.5)))
    : Math.max(0, Math.round(perf * (isCarry ? 5.5 : 4.2) + (rand() * 4 - 1.5)));

  const deaths = Math.max(
    0,
    Math.round(((win ? 3.2 : 6.4) / member.skill) * (0.65 + rand() * 0.85))
  );

  const assists = isSup
    ? Math.max(2, Math.round(perf * (10 + rand() * 8)))
    : Math.max(1, Math.round(perf * (isJgl ? 7.5 : 5.5) + rand() * 4));

  const csPerMin = isSup ? 1.1 : isJgl ? 5.6 : 6.4 + (member.skill - 0.9) * 2.2;
  const cs = Math.max(15, Math.round(mins * csPerMin * (0.85 + rand() * 0.3)));
  const jungleMinionsKilled = isJgl ? Math.round(cs * 0.78) : Math.round(cs * 0.06);
  const minionsKilled = Math.max(0, cs - jungleMinionsKilled);

  // 성민CS먹방은 돈은 많이 먹지만 딜을 덜 넣는 "먹튀" 패턴을 가끔 연출
  const isGreedyFarmer = member.name === '성민CS먹방';
  const goldBase = isSup
    ? mins * 305 + assists * 120
    : mins * (360 + (win ? 45 : 0)) + kills * 300 + assists * 110 + cs * 21;
  const goldEarned = Math.round(goldBase * (isGreedyFarmer ? 1.14 : 0.94 + rand() * 0.14));
  const goldSpent = Math.round(goldEarned * (0.88 + rand() * 0.1));

  const dmgBase = isSup
    ? mins * 320 * perf
    : mins * (isCarry ? 840 : 690) * perf * (isGreedyFarmer ? 0.62 : 1.0);
  const damageToChampions = Math.max(2800, Math.round(dmgBase * (0.82 + rand() * 0.36)));

  const damageTaken = Math.round(
    mins * (position === 'TOP' || isJgl ? 920 : 580) * (0.85 + rand() * 0.35)
  );
  const damageMitigated = Math.round(
    damageTaken * (position === 'TOP' || isSup ? 1.15 : 0.45) * (0.8 + rand() * 0.4)
  );
  const damageToTurrets = Math.round(
    (win ? 4800 : 1700) * (position === 'TOP' || position === 'BOTTOM' ? 1.35 : 0.65) * (0.5 + rand() * 1.1)
  );
  const damageToObjectives = Math.round(
    (isJgl ? 22000 : 9500) * (win ? 1.3 : 0.7) * (0.6 + rand() * 0.8)
  );

  const visionScore = Math.round(
    mins * (isSup ? 2.2 : isJgl ? 1.1 : 0.72) * (0.8 + rand() * 0.45)
  );
  const wardsPlaced = Math.max(3, Math.round(visionScore * 0.48));
  const wardsKilled = Math.max(0, Math.round(visionScore * 0.18));
  const controlWardsBought =
    member.name === '준호야스오장인'
      ? 0
      : isSup
        ? Math.round(5 + rand() * 6)
        : Math.round(rand() * 4);

  const avgRespawn = 24 + mins * 0.65;
  const totalTimeSpentDead = Math.min(
    Math.round(durationSec * 0.42),
    Math.round(deaths * avgRespawn * (0.85 + rand() * 0.3))
  );

  const enemyMissingPings =
    member.name === '준호야스오장인'
      ? Math.round(14 + rand() * 18)
      : Math.round(2 + rand() * 9);

  const runePreset =
    SAMPLE_RUNES_BY_POS[position][Math.floor(rand() * SAMPLE_RUNES_BY_POS[position].length)] ??
    SAMPLE_RUNES_BY_POS.UNKNOWN[0];
  const spellPreset =
    SAMPLE_SPELLS_BY_POS[position][Math.floor(rand() * SAMPLE_SPELLS_BY_POS[position].length)] ??
    SAMPLE_SPELLS_BY_POS.UNKNOWN[0];
  const trinketPreset =
    SAMPLE_TRINKET_BY_POS[position][Math.floor(rand() * SAMPLE_TRINKET_BY_POS[position].length)] ??
    3340;

  return {
    name: member.name,
    tagLine: member.tagLine,
    playerKey: member.name.toLowerCase().replace(/\s+/g, ''),
    champion,
    team,
    win,
    position,
    level: Math.min(18, Math.max(11, Math.round(mins * 0.48 + (win ? 1 : 0)))),
    kills,
    deaths,
    assists,
    goldEarned,
    goldSpent,
    cs,
    minionsKilled,
    jungleMinionsKilled,
    damageToChampions,
    damageTaken,
    damageMitigated,
    damageToTurrets,
    damageToObjectives,
    healOnTeammates: isSup ? Math.round(2000 + rand() * 5500) : Math.round(rand() * 500),
    shieldOnTeammates: isSup ? Math.round(1800 + rand() * 4800) : Math.round(rand() * 600),
    visionScore,
    wardsPlaced,
    wardsKilled,
    controlWardsBought,
    timeCCingOthers: Math.round((isSup || position === 'TOP' ? 32 : 15) * (0.7 + rand() * 0.7)),
    totalTimeSpentDead,
    longestTimeSpentLiving: Math.max(120, Math.round((durationSec - totalTimeSpentDead) / Math.max(1, deaths))),
    doubleKills: kills >= 6 ? Math.floor(rand() * 3) : 0,
    tripleKills: kills >= 10 && rand() > 0.65 ? 1 : 0,
    quadraKills: kills >= 13 && rand() > 0.85 ? 1 : 0,
    pentaKills: 0,
    firstBlood: false,
    turretsKilled: Math.floor(damageToTurrets / 3200),
    enemyMissingPings,
    totalPings: enemyMissingPings + Math.round(10 + rand() * 25),
    items:
      SAMPLE_ITEMS_BY_POS[position][
        Math.floor(rand() * SAMPLE_ITEMS_BY_POS[position].length)
      ] ?? [],
    trinket: trinketPreset,
    summonerSpells: spellPreset,
    keystoneId: runePreset.keystoneId,
    primaryRuneStyle: runePreset.primaryRuneStyle,
    subRuneStyle: runePreset.subRuneStyle,
    perks: runePreset.perks,
    statPerks: runePreset.statPerks,
  };
}

export const SAMPLE_DEFAULT_MY_ACCOUNTS = ['민수탑신병자', '민수부계정'];

export function generateSampleInhouseMatches(): ParsedMatch[] {
  const now = Date.now();
  const inhouseMatches: ParsedMatch[] = BLUEPRINTS.map((bp) => {
    const rand = seededRandom(bp.seed);
    const bluePlayers = bp.blueIndices.map((idx, posIdx) =>
      createPlayerStats(
        ROSTER[idx],
        POSITIONS[posIdx],
        100,
        bp.winningTeam === 100,
        bp.durationSec,
        rand
      )
    );
    const redPlayers = bp.redIndices.map((idx, posIdx) =>
      createPlayerStats(
        ROSTER[idx],
        POSITIONS[posIdx],
        200,
        bp.winningTeam === 200,
        bp.durationSec,
        rand
      )
    );
    const players = [...bluePlayers, ...redPlayers];
    // 퍼블 지정
    const fbCandidate = players.reduce((best, p) => (p.kills > best.kills ? p : best), players[0]);
    fbCandidate.firstBlood = true;

    return {
      id: bp.id,
      fileName: `${bp.id}.rofl`,
      gameDurationSec: bp.durationSec,
      gameVersion: '15.2.651.2026',
      playedAt: now - bp.daysAgo * 24 * 60 * 60 * 1000,
      winningTeam: bp.winningTeam,
      players,
      category: 'inhouse',
      isSample: true,
    };
  });

  // 개인 전적(솔랭/부계정 포함) 샘플 4판
  const altAccount: RosterMember = {
    name: '민수부계정',
    tagLine: 'KR2',
    mainPos: 'MIDDLE',
    skill: 1.12,
    champs: {
      TOP: ['Aatrox', 'Gnar', 'Jax'],
      JUNGLE: ['LeeSin', 'Viego'],
      MIDDLE: ['Yone', 'Sylas', 'Ahri'],
      BOTTOM: ['Ezreal'],
      UTILITY: ['Thresh'],
      UNKNOWN: ['Yone'],
    },
  };

  const personalConfigs = [
    { id: 'SAMPLE-SOLO-01', daysAgo: 6, dur: 1840, useAlt: false, win: true, seed: 901 },
    { id: 'SAMPLE-SOLO-02', daysAgo: 4, dur: 2110, useAlt: true, win: true, seed: 902 },
    { id: 'SAMPLE-SOLO-03', daysAgo: 3, dur: 1720, useAlt: true, win: false, seed: 903 },
    { id: 'SAMPLE-SOLO-04', daysAgo: 1, dur: 2030, useAlt: false, win: true, seed: 904 },
  ];

  const personalMatches: ParsedMatch[] = personalConfigs.map((cfg) => {
    const rand = seededRandom(cfg.seed);
    const meMember = cfg.useAlt ? altAccount : ROSTER[0];
    const myPosIdx = cfg.useAlt ? 2 : 0; // 부계는 미드, 본계는 탑
    const blueRoster = [ROSTER[0], ROSTER[1], ROSTER[2], ROSTER[3], ROSTER[4]];
    blueRoster[myPosIdx] = meMember;
    const redRoster = [ROSTER[5], ROSTER[6], ROSTER[7], ROSTER[8], ROSTER[9]];

    const bluePlayers = blueRoster.map((m, idx) =>
      createPlayerStats(m, POSITIONS[idx], 100, cfg.win, cfg.dur, rand)
    );
    const redPlayers = redRoster.map((m, idx) =>
      createPlayerStats(m, POSITIONS[idx], 200, !cfg.win, cfg.dur, rand)
    );

    return {
      id: cfg.id,
      fileName: `${cfg.id}.rofl`,
      gameDurationSec: cfg.dur,
      gameVersion: '15.2.651.2026',
      playedAt: now - cfg.daysAgo * 24 * 60 * 60 * 1000,
      winningTeam: cfg.win ? 100 : 200,
      players: [...bluePlayers, ...redPlayers],
      category: 'personal',
      isSample: true,
    };
  });

  return [...inhouseMatches, ...personalMatches];
}
