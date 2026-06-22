export interface TextProgress {
  wpm: number;
  accuracy: number;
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

/** Saves result if it beats the existing best WPM. Returns updated map. */
export function saveResult(
  id: string,
  wpm: number,
  accuracy: number,
): ProgressMap {
  const map = loadProgress();
  const existing = map[id];
  if (!existing || wpm > existing.wpm) {
    map[id] = { wpm: Math.round(wpm), accuracy: Math.round(accuracy), completedAt: Date.now() };
    try { localStorage.setItem(KEY, JSON.stringify(map)); } catch { /* storage full */ }
  }
  return { ...map };
}
