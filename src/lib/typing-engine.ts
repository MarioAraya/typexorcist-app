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
    lookahead: [],
  };
}

/**
 * Apply a single keystroke.
 *
 * Wrong key → stuck: cursor doesn't advance, stuckKey is set.
 * Correct key while stuck → advance, clear stuckKey.
 * Backspace while stuck → clear stuckKey without advancing.
 * Multiple wrong presses at same stuck position: update stuckKey, no new error.
 *
 * Soft-error autocorrect: while stuck at position N, if the user types 3
 * consecutive chars that match positions N+1, N+2, N+3, the stuck position
 * is auto-advanced as "soft-error" and those 3 positions as "correct".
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
      return { ...state, stuckKey: null, lookahead: [] };
    }

    const expected = state.text[state.cursor];
    if (key === expected) {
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
        lookahead: [],
        completedAt,
      };
    }

    // Check if key extends the lookahead sequence (matches N+1+len position)
    const nextPos = state.cursor + 1 + state.lookahead.length;
    if (nextPos < state.text.length && key === state.text[nextPos]) {
      const lookahead = [...state.lookahead, key];
      if (lookahead.length >= 3) {
        // Autocorrect: soft-error at cursor, advance through lookahead chars
        const entries = state.entries.slice();
        entries[state.cursor] = "soft-error";
        let cursor = state.cursor + 1;
        for (const _ch of lookahead) {
          entries[cursor] = "correct";
          cursor++;
        }
        const completedAt = cursor === state.text.length ? now : null;
        return {
          ...state,
          cursor,
          entries,
          keystrokes: state.keystrokes + lookahead.length,
          stuckKey: null,
          lookahead: [],
          completedAt,
        };
      }
      return { ...state, lookahead };
    }

    // Wrong key: update ghost, reset lookahead, no new error
    return { ...state, stuckKey: key, lookahead: [] };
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
  // soft-error chars count toward WPM (autocorrect advanced them)
  const correctChars = state.entries.filter(
    (e) => e === "correct" || e === "soft-error",
  ).length;
  const end = state.completedAt ?? now;
  const elapsedMs = state.startedAt === null ? 0 : end - state.startedAt;

  return {
    wpm: computeWpm(correctChars, elapsedMs),
    accuracy: computeAccuracy(state.keystrokes, state.keystrokes + state.errorCount),
    elapsedSeconds: Math.round(elapsedMs / 1000),
    errors: state.errorCount,
  };
}
