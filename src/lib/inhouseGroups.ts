import type { InhouseGroup, ParsedMatch } from '../types/rofl';

const STORAGE_KEY = 'lol-inhouse-board:groups:v1';

export const DEFAULT_INHOUSE_GROUP_ID = 'group-1';

export const DEFAULT_INHOUSE_GROUPS: InhouseGroup[] = [
  { id: 'group-1', name: '내전 1', createdAt: 1 },
  { id: 'group-2', name: '내전 2', createdAt: 2 },
];

export const SAMPLE_INHOUSE_GROUPS: InhouseGroup[] = [
  { id: 'group-1', name: '샘플 내전 1', createdAt: 1 },
  { id: 'group-2', name: '샘플 내전 2', createdAt: 2 },
];

export function loadInhouseGroups(): InhouseGroup[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_INHOUSE_GROUPS.map((g) => ({ ...g }));
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_INHOUSE_GROUPS.map((g) => ({ ...g }));
    const valid = parsed.filter(
      (g): g is InhouseGroup =>
        g &&
        typeof g.id === 'string' &&
        g.id.trim().length > 0 &&
        typeof g.name === 'string' &&
        g.name.trim().length > 0
    );
    if (valid.length === 0) return DEFAULT_INHOUSE_GROUPS.map((g) => ({ ...g }));
    return valid;
  } catch {
    return DEFAULT_INHOUSE_GROUPS.map((g) => ({ ...g }));
  }
}

export function saveInhouseGroups(groups: InhouseGroup[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(groups));
  } catch {
    // ignore storage quota errors
  }
}

export function createNextInhouseGroup(existing: InhouseGroup[]): InhouseGroup {
  const existingIds = new Set(existing.map((g) => g.id));
  const existingNames = new Set(existing.map((g) => g.name.trim()));

  let num = existing.length + 1;
  while (existingIds.has(`group-${num}`) || existingNames.has(`내전 ${num}`)) {
    num += 1;
  }

  return {
    id: `group-${num}`,
    name: `내전 ${num}`,
    createdAt: Date.now(),
  };
}

export function resolveMatchGroupId(match: ParsedMatch, groups: InhouseGroup[]): string {
  const fallbackId = groups[0]?.id ?? DEFAULT_INHOUSE_GROUP_ID;
  if (!match.inhouseGroupId) return fallbackId;
  if (groups.some((g) => g.id === match.inhouseGroupId)) {
    return match.inhouseGroupId;
  }
  return fallbackId;
}
