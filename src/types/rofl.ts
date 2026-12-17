export type TeamId = 100 | 200;

export type Position = 'TOP' | 'JUNGLE' | 'MIDDLE' | 'BOTTOM' | 'UTILITY' | 'UNKNOWN';

export type MatchCategory = 'inhouse' | 'personal';

export interface InhouseGroup {
  id: string;
  name: string;
  createdAt: number;
}

export interface PlayerMatchStats {
  /** 표시용 이름 (Riot ID 게임명 또는 구 소환사명) */
  name: string;
  /** 태그라인 (있을 경우, 예: KR1) */
  tagLine: string;
  /** 플레이어 정규화 키 (대소문자/공백 무시하여 동일인 집계) */
  playerKey: string;
  /** 챔피언 영문 내부명 (SKIN) */
  champion: string;
  team: TeamId;
  win: boolean;
  position: Position;
  level: number;

  kills: number;
  deaths: number;
  assists: number;

  goldEarned: number;
  goldSpent: number;
  cs: number;
  minionsKilled: number;
  jungleMinionsKilled: number;

  damageToChampions: number;
  damageTaken: number;
  damageMitigated: number;
  damageToTurrets: number;
  damageToObjectives: number;
  healOnTeammates: number;
  shieldOnTeammates: number;

  visionScore: number;
  wardsPlaced: number;
  wardsKilled: number;
  controlWardsBought: number;

  timeCCingOthers: number;
  totalTimeSpentDead: number;
  longestTimeSpentLiving: number;

  doubleKills: number;
  tripleKills: number;
  quadraKills: number;
  pentaKills: number;
  firstBlood: boolean;
  turretsKilled: number;

  enemyMissingPings: number;
  totalPings: number;

  /** 일반 아이템 슬롯 (최대 6칸, ITEM0~ITEM5) */
  items: number[];
  /** 장신구 / 와드 슬롯 (ITEM6) */
  trinket?: number;
  /** 소환사 주문 ID [D, F] (리플레이에 포함된 경우) */
  summonerSpells?: [number, number];
  /** 핵심 룬 ID (KEYSTONE_ID / PERK0) */
  keystoneId?: number;
  /** 주 룬 빌드 ID (PERK_PRIMARY_STYLE) */
  primaryRuneStyle?: number;
  /** 보조 룬 빌드 ID (PERK_SUB_STYLE) */
  subRuneStyle?: number;
  /** 세부 룬 6개 [PERK0(핵심), PERK1, PERK2, PERK3, PERK4(보조1), PERK5(보조2)] */
  perks?: number[];
  /** 능력치 파편 3개 [공격, 유연, 방어] (STAT_PERK_0~2) */
  statPerks?: number[];
}

export interface ParsedMatch {
  /** 고유 ID (중복 업로드 방지용) */
  id: string;
  /** 원본 파일명 */
  fileName: string;
  /** 게임 길이 (초) */
  gameDurationSec: number;
  /** 패치/클라이언트 버전 (예: 14.23.636.1234) */
  gameVersion: string;
  /** 파일 수정일 또는 업로드 시각 (ms) */
  playedAt: number;
  /** 승리 팀 */
  winningTeam: TeamId;
  /** 10명 플레이어 통계 */
  players: PlayerMatchStats[];
  /** 경기 분류 (내전 vs 개인 전적, 미지정 시 inhouse) */
  category?: MatchCategory;
  /** 내전 세션(그룹) ID (미지정 시 기본 첫 번째 세션으로 간주) */
  inhouseGroupId?: string;
  /**
   * 이 경기에서 내 계정(ME)을 직접 지정하는 오버라이드 값
   * - undefined: 자동 감지 (전역 내 계정 목록 사용)
   * - '__NONE__': 이 경기는 내 계정 없음 (개인 전적 집계 제외)
   * - 그 외 playerKey: 해당 플레이어만 이 경기의 내 계정으로 취급
   */
  myPlayerKeyOverride?: string;
  /** 샘플 데이터 여부 */
  isSample?: boolean;
}

export interface FunBadge {
  id: string;
  label: string;
  emoji: string;
  description: string;
  tone: 'gold' | 'positive' | 'neutral' | 'roast';
}

export interface PlayerEfficiencyMetrics {
  playerKey: string;
  name: string;
  champion: string;
  team: TeamId;
  position: Position;
  win: boolean;
  /** 1,000 골드당 챔피언 딜량 */
  dmgPer1kGold: number;
  /** 팀 내 딜량 비중 (%) */
  damageShare: number;
  /** 팀 내 골드 비중 (%) */
  goldShare: number;
  /** 킬 관여율 (%) */
  killParticipation: number;
  /** 회색화면 지분율 (전체 게임 시간 중 사망 상태 비율, %) */
  deadTimeRatio: number;
  /** 종합 경기 퍼포먼스 점수 (0~100, 팀 내 MVP / 범인 판별용) */
  impactScore: number;
  /** 경기 내 부여된 뱃지들 */
  badges: FunBadge[];
  /** MVP / ACE / 범인 태그 */
  roleTag?: 'MVP' | 'ACE' | 'CULPRIT';
}

export interface LaneMatchup {
  position: Position;
  blue: PlayerMatchStats;
  red: PlayerMatchStats;
  blueMetrics: PlayerEfficiencyMetrics;
  redMetrics: PlayerEfficiencyMetrics;
  winner: 'blue' | 'red' | 'even';
  goldDiff: number; // blue - red
  dmgDiff: number;
  csDiff: number;
  visionDiff: number;
  scoreDiff: number;
}

export interface PlayerAggregate {
  playerKey: string;
  name: string;
  tagLine: string;
  games: number;
  wins: number;
  losses: number;
  winRate: number;
  elo: number;
  eloDeltaLast: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  kda: number;
  avgDamage: number;
  avgGold: number;
  avgDmgPer1kGold: number;
  avgDeadTimeRatio: number;
  avgVisionScore: number;
  avgControlWards: number;
  avgTurretDamage: number;
  avgImpactScore: number;
  mvpCount: number;
  culpritCount: number;
  favoritePositions: { position: Position; count: number }[];
  topChampions: { champion: string; games: number; wins: number; winRate: number; kda: number }[];
  recentResults: boolean[];
}

export interface PairRelation {
  playerAKey: string;
  playerAName: string;
  playerBKey: string;
  playerBName: string;
  games: number;
  wins: number; // A 기준 승수 (듀오면 공동 승수, 천적이면 A가 B를 상대로 이긴 수)
  winRate: number;
}

export interface ChampionAggregate {
  champion: string;
  games: number;
  wins: number;
  winRate: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  kda: number;
  avgDmgPer1kGold: number;
  avgDamage: number;
  topPlayer: { name: string; games: number; wins: number; winRate: number } | null;
}

export interface InhouseExportBundle {
  version: 1;
  exportedAt: number;
  matches: ParsedMatch[];
  inhouseGroups?: InhouseGroup[];
}
