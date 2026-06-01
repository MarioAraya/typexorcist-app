import type { Stats, TypingState } from "./types";

/** Create the initial typing state for a target text. */
export function createState(text: string): TypingState {
  return {
    text,
    cursor: 0,
    entries: Array.from({ length: text.length }, () => "pending"),
    errorCount: 0,
    keystrokes: 0,
    startedAt: null,
    completedAt: null,
  };
}

/**
 * Apply a single keystroke.
 * @param key a single printable character, or "Backspace".
 * @param now ms timestamp (Date.now()), used to start/complete timing.
 */
export function applyKeystroke(
  state: TypingState,
  key: string,
  now: number,
): TypingState {
  // Ignore everything once the text is complete.
  if (state.completedAt !== null) return state;

  if (key === "Backspace") {
    if (state.cursor === 0) return state;
    const entries = state.entries.slice();
    const cursor = state.cursor - 1;
    entries[cursor] = "pending";
    return { ...state, cursor, entries };
  }

  // Single printable character: compare against the target char.
  const expected = state.text[state.cursor];
  const correct = key === expected;
  const entries = state.entries.slice();
  entries[state.cursor] = correct ? "correct" : "incorrect";
  const cursor = state.cursor + 1;
  const startedAt = state.startedAt ?? now;
  const completedAt = cursor === state.text.length ? now : null;

  return {
    ...state,
    cursor,
    entries,
    keystrokes: state.keystrokes + 1,
    errorCount: state.errorCount + (correct ? 0 : 1),
    startedAt,
    completedAt,
  };
}

/** Words-per-minute: correctChars / 5 / minutes. */
export function computeWpm(correctChars: number, elapsedMs: number): number {
  if (elapsedMs <= 0) return 0;
  const minutes = elapsedMs / 60000;
  return correctChars / 5 / minutes;
}

/** Accuracy 0–100: correctKeystrokes / totalKeystrokes * 100. */
export function computeAccuracy(
  correctKeystrokes: number,
  totalKeystrokes: number,
): number {
  if (totalKeystrokes === 0) return 100;
  return (correctKeystrokes / totalKeystrokes) * 100;
}

/** Derive live stats from state at time `now`. */
export function computeStats(state: TypingState, now: number): Stats {
  const correctChars = state.entries.filter((e) => e === "correct").length;
  const end = state.completedAt ?? now;
  const elapsedMs = state.startedAt === null ? 0 : end - state.startedAt;
  const correctKeystrokes = state.keystrokes - state.errorCount;

  return {
    wpm: computeWpm(correctChars, elapsedMs),
    accuracy: computeAccuracy(correctKeystrokes, state.keystrokes),
    elapsedSeconds: Math.round(elapsedMs / 1000),
    errors: state.errorCount,
  };
}
