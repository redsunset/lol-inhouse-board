import type { ParsedMatch, PlayerMatchStats, Position, TeamId } from '../types/rofl';

interface RawRoflMetadata {
  gameLength?: number;
  gameVersion?: string;
  lastGameChunkId?: number;
  lastKeyFrameId?: number;
  statsJson?: string;
}

type RawPlayerStat = Record<string, string | number | undefined>;

const SLICE_BYTES = 512 * 1024; // 512KB (앞/뒤만 읽어 대용량 리플레이도 즉시 파싱)

function toNum(v: unknown, fallback = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string' && v.trim() !== '') {
    const parsed = Number(v);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function toStr(v: unknown, fallback = ''): string {
  if (typeof v === 'string') return v;
  if (typeof v === 'number') return String(v);
  return fallback;
}

function normalizePosition(raw: RawPlayerStat): Position {
  const candidates = [
    toStr(raw.INDIVIDUAL_POSITION),
    toStr(raw.TEAM_POSITION),
    toStr(raw.ROLE),
  ];

  for (const c of candidates) {
    const upper = c.toUpperCase();
    if (upper === 'TOP') return 'TOP';
    if (upper === 'JUNGLE') return 'JUNGLE';
    if (upper === 'MIDDLE' || upper === 'MID') return 'MIDDLE';
    if (upper === 'BOTTOM' || upper === 'BOT' || upper === 'ADC') return 'BOTTOM';
    if (upper === 'UTILITY' || upper === 'SUPPORT' || upper === 'SUP') return 'UTILITY';
  }
  return 'UNKNOWN';
}

/**
 * 팀 내 UNKNOWN 포지션이 있을 때 남은 표준 포지션을 순서대로 보정
 */
function assignMissingPositions(players: PlayerMatchStats[]): PlayerMatchStats[] {
  const standardOrder: Position[] = ['TOP', 'JUNGLE', 'MIDDLE', 'BOTTOM', 'UTILITY'];
  const result = players.map((p) => ({ ...p }));

  for (const team of [100, 200] as TeamId[]) {
    const teamPlayers = result.filter((p) => p.team === team);
    const used = new Set<Position>();
    for (const p of teamPlayers) {
      if (p.position !== 'UNKNOWN' && !used.has(p.position)) {
        used.add(p.position);
      } else if (used.has(p.position)) {
        p.position = 'UNKNOWN';
      }
    }
    const remaining = standardOrder.filter((pos) => !used.has(pos));
    let idx = 0;
    for (const p of teamPlayers) {
      if (p.position === 'UNKNOWN' && idx < remaining.length) {
        p.position = remaining[idx++];
      }
    }
  }

  return result;
}

/**
 * 주어진 문자열에서 `"statsJson"`을 포함하는 최외곽 JSON 객체 추출
 */
function extractMetadataJsonFromText(text: string): RawRoflMetadata | null {
  const markerIdx = text.indexOf('"statsJson"');
  if (markerIdx === -1) return null;

  // marker 이전에서 시작 중괄호 '{' 후보들을 역방향으로 탐색
  for (let start = markerIdx; start >= Math.max(0, markerIdx - 2048); start--) {
    if (text[start] !== '{') continue;

    let depth = 0;
    let inString = false;
    let escaped = false;

    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (inString) {
        if (escaped) {
          escaped = false;
        } else if (ch === '\\') {
          escaped = true;
        } else if (ch === '"') {
          inString = false;
        }
      } else {
        if (ch === '"') {
          inString = true;
        } else if (ch === '{') {
          depth++;
        } else if (ch === '}') {
          depth--;
          if (depth === 0) {
            const candidate = text.slice(start, i + 1);
            try {
              const parsed = JSON.parse(candidate) as RawRoflMetadata;
              if (parsed && typeof parsed.statsJson === 'string') {
                return parsed;
              }
            } catch {
              // 다른 시작점으로 재시도
            }
            break;
          }
        }
      }
    }
  }

  return null;
}

/**
 * ROFL v1 (헤더 오프셋 기반) 파싱 시도
 */
function tryParseRoflV1Header(buffer: ArrayBuffer): RawRoflMetadata | null {
  if (buffer.byteLength < 288) return null;
  const view = new DataView(buffer);

  // Magic: "RIOT\0\0"
  if (
    view.getUint8(0) !== 0x52 ||
    view.getUint8(1) !== 0x49 ||
    view.getUint8(2) !== 0x4f ||
    view.getUint8(3) !== 0x54
  ) {
    return null;
  }

  const metadataOffset = view.getUint32(268, true);
  const metadataLength = view.getUint32(272, true);

  if (
    metadataOffset >= 262 &&
    metadataLength > 50 &&
    metadataOffset + metadataLength <= buffer.byteLength
  ) {
    const slice = new Uint8Array(buffer, metadataOffset, metadataLength);
    const jsonStr = new TextDecoder('utf-8', { fatal: false }).decode(slice);
    try {
      const parsed = JSON.parse(jsonStr) as RawRoflMetadata;
      if (parsed && typeof parsed.statsJson === 'string') {
        return parsed;
      }
    } catch {
      return null;
    }
  }

  return null;
}

/**
 * ROFL v2 (파일 끝부분 tail length + JSON) 파싱 시도
 */
function tryParseRoflV2Tail(tailBuffer: ArrayBuffer): RawRoflMetadata | null {
  if (tailBuffer.byteLength < 8) return null;
  const view = new DataView(tailBuffer);
  const metaLen = view.getUint32(tailBuffer.byteLength - 4, true);

  if (metaLen > 50 && metaLen + 4 <= tailBuffer.byteLength) {
    const start = tailBuffer.byteLength - 4 - metaLen;
    const slice = new Uint8Array(tailBuffer, start, metaLen);
    const jsonStr = new TextDecoder('utf-8', { fatal: false }).decode(slice);
    try {
      const parsed = JSON.parse(jsonStr) as RawRoflMetadata;
      if (parsed && typeof parsed.statsJson === 'string') {
        return parsed;
      }
    } catch {
      // 폴백 진행
    }
  }

  return null;
}

function simpleHash(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

export function computeMatchFingerprint(
  match: Pick<ParsedMatch, 'gameDurationSec' | 'gameVersion' | 'players'>
): string {
  const fingerprint = [
    match.gameDurationSec,
    match.gameVersion,
    ...match.players
      .map(
        (p) =>
          `${p.playerKey}:${p.champion}:${p.kills}/${p.deaths}/${p.assists}:${p.damageToChampions}`
      )
      .sort(),
  ].join('|');

  return simpleHash(fingerprint);
}

function buildMatchId(
  fileName: string,
  gameDurationSec: number,
  gameVersion: string,
  players: PlayerMatchStats[]
): string {
  // 예: KR-7123456789.rofl 또는 KR_7123456789.rofl
  const matchFromName = fileName.match(/([A-Z]{2,4}\d?[-_]\d{6,})/i);
  if (matchFromName) {
    return matchFromName[1].toUpperCase().replace('_', '-');
  }

  return `ROFL-${computeMatchFingerprint({ gameDurationSec, gameVersion, players })}`;
}

function normalizePlayer(raw: RawPlayerStat): PlayerMatchStats {
  const riotName = toStr(raw.RIOT_ID_GAME_NAME).trim();
  const legacyName = toStr(raw.NAME).trim();
  const name = riotName || legacyName || 'Unknown';
  const tagLine = toStr(raw.RIOT_ID_TAG_LINE).trim();
  const playerKey = name.toLowerCase().replace(/\s+/g, '');

  const team: TeamId = toStr(raw.TEAM) === '200' ? 200 : 100;
  const win = toStr(raw.WIN).toLowerCase() === 'win';

  const minionsKilled = toNum(raw.MINIONS_KILLED);
  const jungleMinionsKilled = toNum(raw.NEUTRAL_MINIONS_KILLED);

  const enemyMissingPings = toNum(raw.ENEMY_MISSING_PINGS);
  const totalPings =
    enemyMissingPings +
    toNum(raw.ALL_IN_PINGS) +
    toNum(raw.ASSIST_ME_PINGS) +
    toNum(raw.BASIC_PINGS) +
    toNum(raw.COMMAND_PINGS) +
    toNum(raw.DANGER_PINGS) +
    toNum(raw.GET_BACK_PINGS) +
    toNum(raw.HOLD_PINGS) +
    toNum(raw.NEED_VISION_PINGS) +
    toNum(raw.ON_MY_WAY_PINGS) +
    toNum(raw.PUSH_PINGS) +
    toNum(raw.VISION_CLEARED_PINGS);

  const items = [0, 1, 2, 3, 4, 5]
    .map((idx) => toNum(raw[`ITEM${idx}`]))
    .filter((id) => id > 0);
  const trinket = toNum(raw.ITEM6);

  const spell1 =
    toNum(raw.SUMMONER_SPELL_1) ||
    toNum(raw.SPELL1_ID) ||
    toNum(raw.SUMMONER1_ID) ||
    toNum(raw.SPELL1) ||
    toNum(raw.spell1Id);
  const spell2 =
    toNum(raw.SUMMONER_SPELL_2) ||
    toNum(raw.SPELL2_ID) ||
    toNum(raw.SUMMONER2_ID) ||
    toNum(raw.SPELL2) ||
    toNum(raw.spell2Id);
  const summonerSpells: [number, number] | undefined =
    spell1 > 0 || spell2 > 0 ? [spell1, spell2] : undefined;

  const keystoneId = toNum(raw.KEYSTONE_ID) || toNum(raw.PERK0) || undefined;
  const primaryRuneStyle = toNum(raw.PERK_PRIMARY_STYLE) || undefined;
  const subRuneStyle = toNum(raw.PERK_SUB_STYLE) || undefined;

  const rawPerks = [0, 1, 2, 3, 4, 5].map((idx) => toNum(raw[`PERK${idx}`]));
  if (rawPerks[0] === 0 && keystoneId) {
    rawPerks[0] = keystoneId;
  }
  const perks = rawPerks.some((id) => id > 0) ? rawPerks : undefined;

  const rawStatPerks = [0, 1, 2].map((idx) => toNum(raw[`STAT_PERK_${idx}`]));
  const statPerks = rawStatPerks.some((id) => id > 0) ? rawStatPerks : undefined;

  return {
    name,
    tagLine,
    playerKey,
    champion: toStr(raw.SKIN, 'Unknown'),
    team,
    win,
    position: normalizePosition(raw),
    level: toNum(raw.LEVEL, 1),

    kills: toNum(raw.CHAMPIONS_KILLED),
    deaths: toNum(raw.NUM_DEATHS),
    assists: toNum(raw.ASSISTS),

    goldEarned: toNum(raw.GOLD_EARNED),
    goldSpent: toNum(raw.GOLD_SPENT),
    cs: minionsKilled + jungleMinionsKilled,
    minionsKilled,
    jungleMinionsKilled,

    damageToChampions: toNum(raw.TOTAL_DAMAGE_DEALT_TO_CHAMPIONS),
    damageTaken: toNum(raw.TOTAL_DAMAGE_TAKEN),
    damageMitigated: toNum(raw.TOTAL_DAMAGE_SELF_MITIGATED),
    damageToTurrets: toNum(raw.TOTAL_DAMAGE_DEALT_TO_TURRETS),
    damageToObjectives: toNum(raw.TOTAL_DAMAGE_DEALT_TO_OBJECTIVES),
    healOnTeammates: toNum(raw.TOTAL_HEAL_ON_TEAMMATES),
    shieldOnTeammates: toNum(raw.TOTAL_DAMAGE_SHIELDED_ON_TEAMMATES),

    visionScore: toNum(raw.VISION_SCORE),
    wardsPlaced: toNum(raw.WARD_PLACED),
    wardsKilled: toNum(raw.WARD_KILLED),
    controlWardsBought: toNum(raw.VISION_WARDS_BOUGHT_IN_GAME),

    timeCCingOthers: toNum(raw.TIME_CCING_OTHERS),
    totalTimeSpentDead: toNum(raw.TOTAL_TIME_SPENT_DEAD),
    longestTimeSpentLiving: toNum(raw.LONGEST_TIME_SPENT_LIVING),

    doubleKills: toNum(raw.DOUBLE_KILLS),
    tripleKills: toNum(raw.TRIPLE_KILLS),
    quadraKills: toNum(raw.QUADRA_KILLS),
    pentaKills: toNum(raw.PENTA_KILLS),
    firstBlood: toNum(raw.FIRST_BLOOD_KILL) > 0,
    turretsKilled: toNum(raw.TURRETS_KILLED),

    enemyMissingPings,
    totalPings,
    items,
    trinket,
    summonerSpells,
    keystoneId,
    primaryRuneStyle,
    subRuneStyle,
    perks,
    statPerks,
  };
}

/**
 * 브라우저 File 객체에서 .rofl 메타데이터를 초고속으로 파싱한다.
 * ROFL v1(헤더) / ROFL v2(푸터) / 텍스트 스캔 폴백을 모두 지원한다.
 */
export async function parseRoflFile(file: File): Promise<ParsedMatch> {
  const headSize = Math.min(file.size, SLICE_BYTES);
  const headBuffer = await file.slice(0, headSize).arrayBuffer();

  let metadata: RawRoflMetadata | null = tryParseRoflV1Header(headBuffer);

  if (!metadata && file.size > 0) {
    const tailStart = Math.max(0, file.size - SLICE_BYTES);
    const tailBuffer = await file.slice(tailStart, file.size).arrayBuffer();
    metadata = tryParseRoflV2Tail(tailBuffer);

    if (!metadata) {
      const decoder = new TextDecoder('utf-8', { fatal: false });
      metadata =
        extractMetadataJsonFromText(decoder.decode(tailBuffer)) ||
        extractMetadataJsonFromText(decoder.decode(headBuffer));
    }
  }

  if (!metadata || !metadata.statsJson) {
    throw new Error(
      `"${file.name}"에서 리플레이 메타데이터(statsJson)를 찾을 수 없습니다. 올바른 .rofl 파일인지 확인해 주세요.`
    );
  }

  let rawPlayers: RawPlayerStat[];
  try {
    rawPlayers = JSON.parse(metadata.statsJson) as RawPlayerStat[];
  } catch {
    throw new Error(`"${file.name}"의 플레이어 통계 JSON을 해석할 수 없습니다.`);
  }

  if (!Array.isArray(rawPlayers) || rawPlayers.length === 0) {
    throw new Error(`"${file.name}"에 플레이어 통계가 비어 있습니다.`);
  }

  const players = assignMissingPositions(rawPlayers.map(normalizePlayer));
  const gameDurationSec = Math.max(1, Math.round(toNum(metadata.gameLength) / 1000));
  const gameVersion = toStr(metadata.gameVersion, 'Unknown');

  const blueWin = players.some((p) => p.team === 100 && p.win);
  const winningTeam: TeamId = blueWin ? 100 : 200;

  const id = buildMatchId(file.name, gameDurationSec, gameVersion, players);

  return {
    id,
    fileName: file.name,
    gameDurationSec,
    gameVersion,
    playedAt: file.lastModified || Date.now(),
    winningTeam,
    players,
  };
}

/**
 * 이미 저장된 경기(구버전 파서로 저장되어 룬·와드 등이 누락된 경우)에
 * 동일 .rofl 재업로드 시 누락된 메타데이터만 안전하게 보강한다.
 * 변경된 필드가 하나도 없으면 null을 반환한다.
 */
export function enrichMatchMetadata(
  existing: ParsedMatch,
  fresh: ParsedMatch
): ParsedMatch | null {
  const freshByKey = new Map<string, PlayerMatchStats>();
  const freshByChamp = new Map<string, PlayerMatchStats>();
  for (const fp of fresh.players) {
    freshByKey.set(`${fp.team}:${fp.playerKey}`, fp);
    freshByChamp.set(`${fp.team}:${fp.champion}`, fp);
  }

  let changed = false;
  const updatedPlayers = existing.players.map((ep) => {
    const fp =
      freshByKey.get(`${ep.team}:${ep.playerKey}`) ??
      freshByChamp.get(`${ep.team}:${ep.champion}`);
    if (!fp) return ep;

    const next = { ...ep };

    if (ep.trinket === undefined && fp.trinket !== undefined) {
      next.items = fp.items;
      next.trinket = fp.trinket;
      changed = true;
    }
    if (!ep.summonerSpells && fp.summonerSpells) {
      next.summonerSpells = fp.summonerSpells;
      changed = true;
    }
    if (!ep.keystoneId && fp.keystoneId) {
      next.keystoneId = fp.keystoneId;
      changed = true;
    }
    if (!ep.primaryRuneStyle && fp.primaryRuneStyle) {
      next.primaryRuneStyle = fp.primaryRuneStyle;
      changed = true;
    }
    if (!ep.subRuneStyle && fp.subRuneStyle) {
      next.subRuneStyle = fp.subRuneStyle;
      changed = true;
    }
    if ((!ep.perks || ep.perks.length === 0) && fp.perks && fp.perks.length > 0) {
      next.perks = fp.perks;
      changed = true;
    }
    if ((!ep.statPerks || ep.statPerks.length === 0) && fp.statPerks && fp.statPerks.length > 0) {
      next.statPerks = fp.statPerks;
      changed = true;
    }

    return next;
  });

  if (!changed) return null;
  return {
    ...existing,
    players: updatedPlayers,
  };
}
