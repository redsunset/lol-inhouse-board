const MY_ACCOUNTS_KEY = 'rofl-inhouse-my-accounts-v1';

export function normalizeAccountKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, '');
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
