import { loadJson, saveJson } from "./local-store";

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
  return loadJson<ProgressMap>(KEY, {});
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
  saveJson(KEY, map);
  saveLastEntryId(id);
  return { ...map };
}

export type GroupBestMap = Record<string, number>;

const GROUP_BEST_KEY = "textorcist:group-best";

/** Best average wpm ever achieved across a full completed card (keyed by category). */
export function loadGroupBest(): GroupBestMap {
  return loadJson<GroupBestMap>(GROUP_BEST_KEY, {});
}

/** Records this card's average wpm as the new best if it beats the stored one. Returns updated map. */
export function saveGroupBest(category: string, avgWpm: number): GroupBestMap {
  const map = loadGroupBest();
  map[category] = Math.max(map[category] ?? 0, Math.round(avgWpm));
  saveJson(GROUP_BEST_KEY, map);
  return { ...map };
}

const LAST_ENTRY_KEY = "textorcist:last-entry";

/** Id of the last text the user completed — used to highlight its section on the picker. */
export function loadLastEntryId(): string | null {
  return loadJson<string | null>(LAST_ENTRY_KEY, null);
}

function saveLastEntryId(id: string): void {
  saveJson(LAST_ENTRY_KEY, id);
}
