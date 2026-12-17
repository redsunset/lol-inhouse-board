import type { MatchCategory } from '../types/rofl';

export type InhouseTabId = 'overview' | 'efficiency' | 'synergy' | 'champions' | 'matches';
export type PersonalTabId = 'personal-overview' | 'personal-matches';

export interface RouteState {
  mode: MatchCategory;
  inhouseTab: InhouseTabId;
  personalTab: PersonalTabId;
  groupId?: string;
  matchId?: string;
  playerKey?: string;
}

const VALID_INHOUSE_TABS: Set<string> = new Set([
  'overview',
  'efficiency',
  'synergy',
  'champions',
  'matches',
]);

export function parseHashToRoute(hash: string): RouteState {
  const cleaned = hash.replace(/^#\/?/, '');
  const [pathPart = '', queryPart = ''] = cleaned.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const params = new URLSearchParams(queryPart);

  const groupId = params.get('group') || undefined;
  const matchId = params.get('match') || undefined;
  const playerKey = params.get('player') || undefined;

  if (segments[0] === 'personal') {
    const personalTab: PersonalTabId =
      segments[1] === 'matches' ? 'personal-matches' : 'personal-overview';
    return {
      mode: 'personal',
      inhouseTab: 'overview',
      personalTab,
      groupId,
      matchId,
      playerKey,
    };
  }

  const rawTab = segments[0] === 'inhouse' ? segments[1] : segments[0];
  const inhouseTab: InhouseTabId =
    rawTab && VALID_INHOUSE_TABS.has(rawTab) ? (rawTab as InhouseTabId) : 'overview';

  return {
    mode: 'inhouse',
    inhouseTab,
    personalTab: 'personal-overview',
    groupId,
    matchId,
    playerKey,
  };
}

export function buildHashFromRoute(state: RouteState): string {
  const params = new URLSearchParams();

  if (state.mode === 'personal') {
    const sub = state.personalTab === 'personal-matches' ? 'matches' : 'overview';
    if (sub === 'matches' && state.matchId) {
      params.set('match', state.matchId);
    }
    const qs = params.toString();
    return `#/personal/${sub}${qs ? `?${qs}` : ''}`;
  }

  const sub = state.inhouseTab;
  if (state.groupId && state.groupId !== 'group-1') {
    params.set('group', state.groupId);
  }
  if (sub === 'matches' && state.matchId) {
    params.set('match', state.matchId);
  }
  if (sub === 'synergy' && state.playerKey) {
    params.set('player', state.playerKey);
  }
  const qs = params.toString();
  return `#/inhouse/${sub}${qs ? `?${qs}` : ''}`;
}

export function pushRouteHash(state: RouteState, replace = false): void {
  const nextHash = buildHashFromRoute(state);
  if (window.location.hash === nextHash) return;
  if (replace) {
    window.history.replaceState(null, '', nextHash);
  } else {
    window.history.pushState(null, '', nextHash);
  }
}
