import { useEffect, useState } from 'react';

const FALLBACK_VERSION = '15.4.1';
const CACHE_KEY = 'rofl-ddragon-version';

let cachedVersion: string | null = null;
let fetchPromise: Promise<string> | null = null;

/**
 * Riot Data Dragon 최신 버전을 1회 조회하여 캐싱한다. (API 키 불필요)
 */
export async function getDDragonVersion(): Promise<string> {
  if (cachedVersion) return cachedVersion;

  try {
    const saved = sessionStorage.getItem(CACHE_KEY);
    if (saved) {
      cachedVersion = saved;
      return saved;
    }
  } catch {
    // ignore storage error
  }

  if (!fetchPromise) {
    fetchPromise = fetch('https://ddragon.leagueoflegends.com/api/versions.json')
      .then((res) => (res.ok ? (res.json() as Promise<string[]>) : []))
      .then((versions) => {
        const latest = Array.isArray(versions) && versions[0] ? versions[0] : FALLBACK_VERSION;
        cachedVersion = latest;
        try {
          sessionStorage.setItem(CACHE_KEY, latest);
        } catch {
          // ignore
        }
        return latest;
      })
      .catch(() => {
        cachedVersion = FALLBACK_VERSION;
        return FALLBACK_VERSION;
      });
  }

  return fetchPromise;
}

export function useDDragonVersion(): string {
  const [version, setVersion] = useState<string>(cachedVersion || FALLBACK_VERSION);

  useEffect(() => {
    let mounted = true;
    getDDragonVersion().then((v) => {
      if (mounted) setVersion(v);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return version;
}

/**
 * .rofl SKIN 값을 Data Dragon 챔피언 파일명으로 정규화
 */
const CHAMPION_ALIAS: Record<string, string> = {
  fiddlesticks: 'Fiddlesticks',
  wukong: 'MonkeyKing',
  monkeyking: 'MonkeyKing',
  ksante: 'KSante',
  leblanc: 'Leblanc',
  khazix: 'Khazix',
  kaisa: 'Kaisa',
  chogath: 'Chogath',
  velkoz: 'Velkoz',
  kogmaw: 'KogMaw',
  reksai: 'RekSai',
  belveth: 'Belveth',
  masteryi: 'MasterYi',
  missfortune: 'MissFortune',
  tahmkench: 'TahmKench',
  twistedfate: 'TwistedFate',
  xinzhao: 'XinZhao',
  aurelionsol: 'AurelionSol',
  drmundo: 'DrMundo',
  jarvaniv: 'JarvanIV',
  leesin: 'LeeSin',
  renata: 'Renata',
};

export function normalizeChampionImageKey(rawChampion: string): string {
  const cleaned = rawChampion.replace(/[^a-zA-Z0-9]/g, '');
  const lower = cleaned.toLowerCase();
  if (CHAMPION_ALIAS[lower]) return CHAMPION_ALIAS[lower];
  return cleaned || 'Unknown';
}

export function getChampionIconUrl(champion: string, version: string): string {
  const key = normalizeChampionImageKey(champion);
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${key}.png`;
}

export function getItemIconUrl(itemId: number, version: string): string {
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/item/${itemId}.png`;
}

export const KNOWN_TRINKET_IDS = new Set([3340, 3363, 3364, 3330, 3513]);

const TRINKET_LABELS: Record<number, string> = {
  3340: '투명 와드 (노랑)',
  3364: '예언자의 렌즈 (빨강)',
  3363: '망원형 개조 (파랑)',
  3330: '허수아비 (피들스틱)',
  3513: '전령의 눈',
  2055: '제어 와드',
};

export function getTrinketName(itemId?: number): string {
  if (!itemId || itemId <= 0) return '와드 없음';
  return TRINKET_LABELS[itemId] ?? `장신구 #${itemId}`;
}

export interface SummonerSpellMeta {
  key: string;
  name: string;
}

const SUMMONER_SPELL_MAP: Record<number, SummonerSpellMeta> = {
  1: { key: 'SummonerBoost', name: '정화' },
  3: { key: 'SummonerExhaust', name: '탈진' },
  4: { key: 'SummonerFlash', name: '점멸' },
  6: { key: 'SummonerHaste', name: '유체화' },
  7: { key: 'SummonerHeal', name: '회복' },
  11: { key: 'SummonerSmite', name: '강타' },
  12: { key: 'SummonerTeleport', name: '순간이동' },
  13: { key: 'SummonerMana', name: '총명' },
  14: { key: 'SummonerDot', name: '점화' },
  21: { key: 'SummonerBarrier', name: '방어막' },
  32: { key: 'SummonerSnowball', name: '표식' },
};

export function getSummonerSpellMeta(spellId?: number): SummonerSpellMeta | null {
  if (!spellId || spellId <= 0) return null;
  return SUMMONER_SPELL_MAP[spellId] ?? null;
}

export function getSummonerSpellIconUrl(spellId: number, version: string): string | null {
  const meta = getSummonerSpellMeta(spellId);
  if (!meta) return null;
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/spell/${meta.key}.png`;
}

export interface RuneMeta {
  name: string;
  icon: string;
}

/** Data Dragon runesReforged.json 로드 전/실패 시에도 즉시 표시할 기본 룬 맵 */
const FALLBACK_RUNE_MAP: Record<number, RuneMeta> = {
  // 5대 룬 빌드
  8000: { name: '정밀', icon: 'perk-images/Styles/7201_Precision.png' },
  8100: { name: '지배', icon: 'perk-images/Styles/7200_Domination.png' },
  8200: { name: '마법', icon: 'perk-images/Styles/7202_Sorcery.png' },
  8300: { name: '영감', icon: 'perk-images/Styles/7203_Whimsy.png' },
  8400: { name: '결의', icon: 'perk-images/Styles/7204_Resolve.png' },
  // 정밀 핵심 룬
  8005: { name: '집중 공격', icon: 'perk-images/Styles/Precision/PressTheAttack/PressTheAttack.png' },
  8008: { name: '치명적 속도', icon: 'perk-images/Styles/Precision/LethalTempo/LethalTempoTemp.png' },
  8010: { name: '정복자', icon: 'perk-images/Styles/Precision/Conqueror/Conqueror.png' },
  8021: { name: '기민한 발놀림', icon: 'perk-images/Styles/Precision/FleetFootwork/FleetFootwork.png' },
  // 지배 핵심 룬
  8112: { name: '감전', icon: 'perk-images/Styles/Domination/Electrocute/Electrocute.png' },
  8128: { name: '어둠의 수확', icon: 'perk-images/Styles/Domination/DarkHarvest/DarkHarvest.png' },
  9923: { name: '칼날비', icon: 'perk-images/Styles/Domination/HailOfBlades/HailOfBlades.png' },
  // 마법 핵심 룬
  8214: { name: '콩콩이 소환', icon: 'perk-images/Styles/Sorcery/SummonAery/SummonAery.png' },
  8229: { name: '신비로운 유성', icon: 'perk-images/Styles/Sorcery/ArcaneComet/ArcaneComet.png' },
  8230: { name: '난입', icon: 'perk-images/Styles/Sorcery/PhaseRush/PhaseRush.png' },
  // 결의 핵심 룬
  8437: { name: '착취의 손아귀', icon: 'perk-images/Styles/Resolve/GraspOfTheUndying/GraspOfTheUndying.png' },
  8439: { name: '여진', icon: 'perk-images/Styles/Resolve/VeteranAftershock/VeteranAftershock.png' },
  8465: { name: '수호자', icon: 'perk-images/Styles/Resolve/Guardian/Guardian.png' },
  // 영감 핵심 룬
  8351: { name: '빙결 강화', icon: 'perk-images/Styles/Inspiration/GlacialAugment/GlacialAugment.png' },
  8360: { name: '봉인 풀린 주문서', icon: 'perk-images/Styles/Inspiration/UnsealedSpellbook/UnsealedSpellbook.png' },
  8369: { name: '선제공격', icon: 'perk-images/Styles/Inspiration/FirstStrike/FirstStrike.png' },
};

const RUNE_CACHE_KEY = 'rofl-ddragon-runes-ko';
let cachedRuneMap: Record<number, RuneMeta> | null = null;
let runeFetchPromise: Promise<Record<number, RuneMeta>> | null = null;

interface RawRuneTree {
  id: number;
  name: string;
  icon: string;
  slots?: { runes?: { id: number; name: string; icon: string }[] }[];
}

export async function getRuneMap(version?: string): Promise<Record<number, RuneMeta>> {
  if (cachedRuneMap) return cachedRuneMap;

  try {
    const saved = sessionStorage.getItem(RUNE_CACHE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Record<number, RuneMeta>;
      cachedRuneMap = { ...FALLBACK_RUNE_MAP, ...parsed };
      return cachedRuneMap;
    }
  } catch {
    // ignore
  }

  if (!runeFetchPromise) {
    runeFetchPromise = (async () => {
      const ver = version || (await getDDragonVersion());
      try {
        const res = await fetch(
          `https://ddragon.leagueoflegends.com/cdn/${ver}/data/ko_KR/runesReforged.json`
        );
        if (!res.ok) throw new Error('runes fetch failed');
        const trees = (await res.json()) as RawRuneTree[];
        const merged: Record<number, RuneMeta> = { ...FALLBACK_RUNE_MAP };
        for (const tree of trees) {
          merged[tree.id] = { name: tree.name, icon: tree.icon };
          for (const slot of tree.slots ?? []) {
            for (const rune of slot.runes ?? []) {
              merged[rune.id] = { name: rune.name, icon: rune.icon };
            }
          }
        }
        cachedRuneMap = merged;
        try {
          sessionStorage.setItem(RUNE_CACHE_KEY, JSON.stringify(merged));
        } catch {
          // ignore
        }
        return merged;
      } catch {
        cachedRuneMap = FALLBACK_RUNE_MAP;
        return FALLBACK_RUNE_MAP;
      }
    })();
  }

  return runeFetchPromise;
}

export function useRuneMap(): Record<number, RuneMeta> {
  const version = useDDragonVersion();
  const [map, setMap] = useState<Record<number, RuneMeta>>(cachedRuneMap || FALLBACK_RUNE_MAP);

  useEffect(() => {
    let mounted = true;
    getRuneMap(version).then((loaded) => {
      if (mounted) setMap(loaded);
    });
    return () => {
      mounted = false;
    };
  }, [version]);

  return map;
}

export function getRuneIconUrl(iconPath: string): string {
  return `https://ddragon.leagueoflegends.com/cdn/img/${iconPath}`;
}

const STAT_PERK_MAP: Record<number, RuneMeta> = {
  5008: { name: '적응형 능력치 +9', icon: 'perk-images/StatMods/StatModsAdaptiveForceIcon.png' },
  5005: { name: '공격 속도 +10%', icon: 'perk-images/StatMods/StatModsAttackSpeedIcon.png' },
  5007: { name: '스킬 가속 +8', icon: 'perk-images/StatMods/StatModsCDRScalingIcon.png' },
  5010: { name: '이동 속도 +2%', icon: 'perk-images/StatMods/StatModsMovementSpeedIcon.png' },
  5001: { name: '성장 체력 +10~180', icon: 'perk-images/StatMods/StatModsHealthScalingIcon.png' },
  5011: { name: '체력 +65', icon: 'perk-images/StatMods/StatModsHealthPlusIcon.png' },
  5013: { name: '강인함 · 둔화 저항 +10%', icon: 'perk-images/StatMods/StatModsTenacityIcon.png' },
  5002: { name: '방어력 +6', icon: 'perk-images/StatMods/StatModsArmorIcon.png' },
  5003: { name: '마법 저항력 +8', icon: 'perk-images/StatMods/StatModsMagicResIcon.png' },
};

export function getStatPerkMeta(statPerkId?: number): RuneMeta | null {
  if (!statPerkId || statPerkId <= 0) return null;
  return STAT_PERK_MAP[statPerkId] ?? null;
}

/* ── Korean Champion Name Map (Data Dragon ko_KR champion.json) ── */

const CHAMP_CACHE_KEY = 'rofl-ddragon-champions-ko';
let cachedChampionMap: Record<string, string> | null = null;
let champFetchPromise: Promise<Record<string, string>> | null = null;

interface RawChampionJson {
  data?: Record<string, { id: string; name: string }>;
}

export async function getChampionNameMap(version?: string): Promise<Record<string, string>> {
  if (cachedChampionMap) return cachedChampionMap;

  try {
    const saved = sessionStorage.getItem(CHAMP_CACHE_KEY);
    if (saved) {
      cachedChampionMap = JSON.parse(saved) as Record<string, string>;
      return cachedChampionMap;
    }
  } catch {
    // ignore storage errors
  }

  if (!champFetchPromise) {
    champFetchPromise = (async () => {
      const ver = version || (await getDDragonVersion());
      try {
        const res = await fetch(
          `https://ddragon.leagueoflegends.com/cdn/${ver}/data/ko_KR/champion.json`
        );
        if (!res.ok) throw new Error('champion.json fetch failed');
        const json = (await res.json()) as RawChampionJson;
        const map: Record<string, string> = {};
        for (const entry of Object.values(json.data ?? {})) {
          if (entry?.id && entry?.name) {
            map[entry.id] = entry.name;
            map[entry.id.toLowerCase()] = entry.name;
          }
        }
        cachedChampionMap = map;
        try {
          sessionStorage.setItem(CHAMP_CACHE_KEY, JSON.stringify(map));
        } catch {
          // ignore quota error
        }
        return map;
      } catch {
        cachedChampionMap = {};
        return {};
      }
    })();
  }

  return champFetchPromise;
}

export function useChampionNameMap(): Record<string, string> {
  const version = useDDragonVersion();
  const [map, setMap] = useState<Record<string, string>>(cachedChampionMap || {});

  useEffect(() => {
    let mounted = true;
    getChampionNameMap(version).then((loaded) => {
      if (mounted) setMap(loaded);
    });
    return () => {
      mounted = false;
    };
  }, [version]);

  return map;
}

export function getChampionKoreanName(
  rawChampion: string,
  champMap: Record<string, string>
): string {
  if (!rawChampion) return '';
  const key = normalizeChampionImageKey(rawChampion);
  return champMap[key] || champMap[key.toLowerCase()] || rawChampion;
}

/* ── Korean Item Metadata Map (Data Dragon ko_KR item.json) ── */

export interface ItemMeta {
  name: string;
  gold: number;
}

const ITEM_CACHE_KEY = 'rofl-ddragon-items-ko';
let cachedItemMap: Record<number, ItemMeta> | null = null;
let itemFetchPromise: Promise<Record<number, ItemMeta>> | null = null;

interface RawItemJson {
  data?: Record<string, { name?: string; gold?: { total?: number } }>;
}

export async function getItemMap(version?: string): Promise<Record<number, ItemMeta>> {
  if (cachedItemMap) return cachedItemMap;

  try {
    const saved = sessionStorage.getItem(ITEM_CACHE_KEY);
    if (saved) {
      cachedItemMap = JSON.parse(saved) as Record<number, ItemMeta>;
      return cachedItemMap;
    }
  } catch {
    // ignore storage errors
  }

  if (!itemFetchPromise) {
    itemFetchPromise = (async () => {
      const ver = version || (await getDDragonVersion());
      try {
        const res = await fetch(
          `https://ddragon.leagueoflegends.com/cdn/${ver}/data/ko_KR/item.json`
        );
        if (!res.ok) throw new Error('item.json fetch failed');
        const json = (await res.json()) as RawItemJson;
        const map: Record<number, ItemMeta> = {};
        for (const [idStr, entry] of Object.entries(json.data ?? {})) {
          const id = Number(idStr);
          if (Number.isFinite(id) && id > 0 && entry?.name) {
            map[id] = {
              name: entry.name,
              gold: typeof entry.gold?.total === 'number' ? entry.gold.total : 0,
            };
          }
        }
        cachedItemMap = map;
        try {
          sessionStorage.setItem(ITEM_CACHE_KEY, JSON.stringify(map));
        } catch {
          // ignore quota error
        }
        return map;
      } catch {
        cachedItemMap = {};
        return {};
      }
    })();
  }

  return itemFetchPromise;
}

export function useItemMap(): Record<number, ItemMeta> {
  const version = useDDragonVersion();
  const [map, setMap] = useState<Record<number, ItemMeta>>(cachedItemMap || {});

  useEffect(() => {
    let mounted = true;
    getItemMap(version).then((loaded) => {
      if (mounted) setMap(loaded);
    });
    return () => {
      mounted = false;
    };
  }, [version]);

  return map;
}

export function getItemTooltip(itemId: number, itemMap: Record<number, ItemMeta>): string {
  const meta = itemMap[itemId];
  if (meta) {
    return meta.gold > 0 ? `${meta.name} (${meta.gold.toLocaleString()}G)` : meta.name;
  }
  if (KNOWN_TRINKET_IDS.has(itemId) || itemId === 2055) {
    return getTrinketName(itemId);
  }
  return `아이템 #${itemId}`;
}
