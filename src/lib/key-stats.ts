/** Persistent per-key error tracking (localStorage), across all sessions. */

const STORAGE_KEY = "typing-key-stats-v1";

export interface KeyStats {
  /** expected char (lowercased) → error count */
  errors: Record<string, number>;
  /** expected char → actual char typed → count */
  confusions: Record<string, Record<string, number>>;
}

function emptyStats(): KeyStats {
  return { errors: {}, confusions: {} };
}

export function loadKeyStats(): KeyStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyStats();
    const parsed = JSON.parse(raw);
    return { errors: parsed.errors ?? {}, confusions: parsed.confusions ?? {} };
  } catch {
    return emptyStats();
  }
}

export function recordKeyError(expected: string, actual: string): void {
  const stats = loadKeyStats();
  const e = expected.toLowerCase();
  const a = actual.toLowerCase();
  stats.errors[e] = (stats.errors[e] ?? 0) + 1;
  stats.confusions[e] = stats.confusions[e] ?? {};
  stats.confusions[e][a] = (stats.confusions[e][a] ?? 0) + 1;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // storage unavailable/full — silently ignore
  }
}

export interface Confusion {
  expected: string;
  actual: string;
  count: number;
}

/** Top N expected→actual mix-ups, sorted by frequency descending. */
export function topConfusions(stats: KeyStats, limit: number): Confusion[] {
  const list: Confusion[] = [];
  for (const expected of Object.keys(stats.confusions)) {
    for (const actual of Object.keys(stats.confusions[expected])) {
      if (actual === expected) continue;
      list.push({ expected, actual, count: stats.confusions[expected][actual] });
    }
  }
  list.sort((a, b) => b.count - a.count);
  return list.slice(0, limit);
}
