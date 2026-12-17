import type { InhouseExportBundle, InhouseGroup, ParsedMatch } from '../types/rofl';

const DB_NAME = 'rofl-inhouse-board-db';
const DB_VERSION = 1;
const STORE_NAME = 'matches';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadAllMatches(): Promise<ParsedMatch[]> {
  try {
    const db = await openDb();
    return await new Promise<ParsedMatch[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result as ParsedMatch[]) || [];
        rows.sort((a, b) => b.playedAt - a.playedAt);
        resolve(rows);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveMatches(matches: ParsedMatch[]): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    for (const m of matches) {
      store.put(m);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteMatchById(id: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllMatches(): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function exportMatchesToJson(
  matches: ParsedMatch[],
  inhouseGroups?: InhouseGroup[]
): string {
  const bundle: InhouseExportBundle = {
    version: 1,
    exportedAt: Date.now(),
    matches,
    ...(inhouseGroups && inhouseGroups.length > 0 ? { inhouseGroups } : {}),
  };
  return JSON.stringify(bundle, null, 2);
}

export interface ImportedBundleData {
  matches: ParsedMatch[];
  inhouseGroups?: InhouseGroup[];
}

export function parseImportedBundle(jsonText: string): ImportedBundleData {
  const parsed = JSON.parse(jsonText) as Partial<InhouseExportBundle> | ParsedMatch[];
  if (Array.isArray(parsed)) {
    return {
      matches: parsed.filter((m) => m && typeof m.id === 'string' && Array.isArray(m.players)),
    };
  }
  if (parsed && Array.isArray(parsed.matches)) {
    const validGroups = Array.isArray(parsed.inhouseGroups)
      ? parsed.inhouseGroups.filter(
          (g): g is InhouseGroup =>
            g &&
            typeof g.id === 'string' &&
            g.id.trim().length > 0 &&
            typeof g.name === 'string' &&
            g.name.trim().length > 0
        )
      : undefined;
    return {
      matches: parsed.matches.filter(
        (m) => m && typeof m.id === 'string' && Array.isArray(m.players)
      ),
      inhouseGroups: validGroups && validGroups.length > 0 ? validGroups : undefined,
    };
  }
  throw new Error('올바른 내전 백업 JSON 형식이 아닙니다.');
}
