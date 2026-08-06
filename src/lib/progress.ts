export interface TextProgress {
  wpm: number;
  accuracy: number;
  errors: number;
  timeSeconds: number;
  completedAt: number;
}

export type ProgressMap = Record<string, TextProgress>;

const KEY = "textorcist:progress";

export function loadProgress(): ProgressMap {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as ProgressMap;
  } catch {
    return {};
  }
}

function best(existing: number | undefined, value: number, better: "higher" | "lower"): number {
  if (existing === undefined) return value;
  return better === "higher" ? Math.max(existing, value) : Math.min(existing, value);
}

/**
 * Saves this run's stats, keeping each metric's own personal best independently
 * (wpm/accuracy: higher wins; errors/time: lower wins). Returns updated map.
 */
export function saveResult(
  id: string,
  wpm: number,
  accuracy: number,
  errors: number,
  timeSeconds: number,
): ProgressMap {
  const map = loadProgress();
  const existing = map[id];
  map[id] = {
    wpm: best(existing?.wpm, Math.round(wpm), "higher"),
    accuracy: best(existing?.accuracy, Math.round(accuracy), "higher"),
    errors: best(existing?.errors, errors, "lower"),
    timeSeconds: best(existing?.timeSeconds, timeSeconds, "lower"),
    completedAt: Date.now(),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(map));
  } catch {
    // storage full — ignore
  }
  saveLastEntryId(id);
  return { ...map };
}

const LAST_ENTRY_KEY = "textorcist:last-entry";

/** Id of the last text the user completed — used to highlight its section on the picker. */
export function loadLastEntryId(): string | null {
  try {
    return localStorage.getItem(LAST_ENTRY_KEY);
  } catch {
    return null;
  }
}

function saveLastEntryId(id: string): void {
  try {
    localStorage.setItem(LAST_ENTRY_KEY, id);
  } catch {
    // ignore
  }
}
