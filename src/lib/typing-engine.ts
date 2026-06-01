import type { Stats, TypingState } from "./types";

const NOT_IMPL = "not implemented";

/** Create the initial typing state for a target text. */
export function createState(_text: string): TypingState {
  throw new Error(NOT_IMPL);
}

/**
 * Apply a single keystroke.
 * @param key a single printable character, or "Backspace".
 * @param now ms timestamp (Date.now()), used to start/complete timing.
 */
export function applyKeystroke(
  _state: TypingState,
  _key: string,
  _now: number,
): TypingState {
  throw new Error(NOT_IMPL);
}

/** Words-per-minute: correctChars / 5 / minutes. */
export function computeWpm(_correctChars: number, _elapsedMs: number): number {
  throw new Error(NOT_IMPL);
}

/** Accuracy 0–100: correctKeystrokes / totalKeystrokes * 100. */
export function computeAccuracy(
  _correctKeystrokes: number,
  _totalKeystrokes: number,
): number {
  throw new Error(NOT_IMPL);
}

/** Derive live stats from state at time `now`. */
export function computeStats(_state: TypingState, _now: number): Stats {
  throw new Error(NOT_IMPL);
}
