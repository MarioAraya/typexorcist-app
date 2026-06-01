export type CharStatus = "pending" | "correct" | "incorrect";

export interface TypingState {
  /** The full target text the user must type. */
  text: string;
  /** Index of the next character to type (caret position). */
  cursor: number;
  /** Per-character status, length === text.length. */
  entries: CharStatus[];
  /** Total wrong keystrokes ever made (corrected ones still count). */
  errorCount: number;
  /** Total character keystrokes made (excludes Backspace). */
  keystrokes: number;
  /** ms timestamp of first keystroke, or null before typing starts. */
  startedAt: number | null;
  /** ms timestamp when cursor reached text.length, or null. */
  completedAt: number | null;
}

export interface Stats {
  wpm: number;
  /** 0–100, correct keystrokes / total keystrokes. */
  accuracy: number;
  elapsedSeconds: number;
  errors: number;
}

export interface TextEntry {
  id: string;
  boss: string;
  order: number;
  characterCount: number;
  text: string;
}
