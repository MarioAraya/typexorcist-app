/**
 * Thin wrapper over localStorage that every persisted module (progress,
 * custom-texts) routes through. The single choke point lets sync.ts observe
 * every local write without progress.ts/custom-texts.ts knowing about Supabase.
 */

type ChangeListener = (key: string, value: unknown) => void;

let listener: ChangeListener | null = null;

/** sync.ts registers itself here; call with null to detach (e.g. on sign-out). */
export function setChangeListener(fn: ChangeListener | null): void {
  listener = fn;
}

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full — ignore, keep in-memory result
  }
  listener?.(key, value);
}
