import type { ParsedMatch, PlayerMatchStats } from '../types/rofl';

const MY_ACCOUNTS_KEY = 'rofl-inhouse-my-accounts-v1';

/** 특정 경기에서 내 계정이 없음을 명시하는 오버라이드 상수 */
export const NO_MY_ACCOUNT_OVERRIDE = '__NONE__';

export function normalizeAccountKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, '');
}

export function resolveMyPlayersInMatch(
  match: ParsedMatch,
  myAccountSet: Set<string>
): PlayerMatchStats[] {
  if (match.myPlayerKeyOverride === NO_MY_ACCOUNT_OVERRIDE) {
    return [];
  }
  if (match.myPlayerKeyOverride) {
    return match.players.filter((p) => p.playerKey === match.myPlayerKeyOverride);
  }
  return match.players.filter((p) => myAccountSet.has(p.playerKey));
}

export function isMyPlayerInMatch(
  match: ParsedMatch,
  playerKey: string,
  myAccountSet: Set<string>
): boolean {
  if (match.myPlayerKeyOverride === NO_MY_ACCOUNT_OVERRIDE) {
    return false;
  }
  if (match.myPlayerKeyOverride) {
    return match.myPlayerKeyOverride === playerKey;
  }
  return myAccountSet.has(playerKey);
}

export function loadMyAccountKeys(): string[] {
  try {
    const raw = localStorage.getItem(MY_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return [...new Set(parsed.filter((v): v is string => typeof v === 'string' && v.trim() !== ''))];
  } catch {
    return [];
  }
}

export function saveMyAccountKeys(keys: string[]): void {
  const unique = [...new Set(keys.map(normalizeAccountKey).filter(Boolean))];
  localStorage.setItem(MY_ACCOUNTS_KEY, JSON.stringify(unique));
}
