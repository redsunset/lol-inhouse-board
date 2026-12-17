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
