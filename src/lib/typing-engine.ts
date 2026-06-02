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
    stuckKey: null,
  };
}

/**
 * Apply a single keystroke.
 *
 * Wrong key → stuck: cursor doesn't advance, stuckKey is set.
 * Correct key while stuck → advance, clear stuckKey.
 * Backspace while stuck → clear stuckKey (unstick) without advancing.
 * Multiple wrong presses at same stuck position: update stuckKey, no new error.
 *
 * @param key a single printable character, or "Backspace".
 * @param now ms timestamp (Date.now()), used to start/complete timing.
 */
export function applyKeystroke(
  state: TypingState,
  key: string,
  now: number,
): TypingState {
  if (state.completedAt !== null) return state;

  // ── Already stuck ─────────────────────────────────────────────────────────
  if (state.stuckKey !== null) {
    if (key === "Backspace") {
      // Unstick without going back (cursor stays; user may try again or backtrack)
      return { ...state, stuckKey: null };
    }
    const expected = state.text[state.cursor];
    if (key === expected) {
      // Correct key: advance and clear stuck
      const entries = state.entries.slice();
      entries[state.cursor] = "correct";
      const cursor = state.cursor + 1;
      const completedAt = cursor === state.text.length ? now : null;
      return {
        ...state,
        cursor,
        entries,
        keystrokes: state.keystrokes + 1,
        stuckKey: null,
        completedAt,
      };
    }
    // Wrong key again: update ghost, no new error count
    return { ...state, stuckKey: key };
  }

  // ── Normal (not stuck) ────────────────────────────────────────────────────
  if (key === "Backspace") {
    if (state.cursor === 0) return state;
    const entries = state.entries.slice();
    const cursor = state.cursor - 1;
    entries[cursor] = "pending";
    return { ...state, cursor, entries };
  }

  const startedAt = state.startedAt ?? now;
  const expected = state.text[state.cursor];

  if (key !== expected) {
    // Wrong key → get stuck (1 error per position)
    return {
      ...state,
      stuckKey: key,
      errorCount: state.errorCount + 1,
      startedAt,
    };
  }

  const entries = state.entries.slice();
  entries[state.cursor] = "correct";
  const cursor = state.cursor + 1;
  const completedAt = cursor === state.text.length ? now : null;

  return {
    ...state,
    cursor,
    entries,
    keystrokes: state.keystrokes + 1,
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

/**
 * Accuracy 0–100.
 * correct = chars successfully typed; total = correct + errorPositions.
 */
export function computeAccuracy(
  correct: number,
  total: number,
): number {
  if (total === 0) return 100;
  return (correct / total) * 100;
}

/** Derive live stats from state at time `now`. */
export function computeStats(state: TypingState, now: number): Stats {
  const correctChars = state.entries.filter((e) => e === "correct").length;
  const end = state.completedAt ?? now;
  const elapsedMs = state.startedAt === null ? 0 : end - state.startedAt;

  return {
    wpm: computeWpm(correctChars, elapsedMs),
    accuracy: computeAccuracy(state.keystrokes, state.keystrokes + state.errorCount),
    elapsedSeconds: Math.round(elapsedMs / 1000),
    errors: state.errorCount,
  };
}
