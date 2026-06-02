export type CharStatus = "pending" | "correct" | "incorrect";

export interface TypingState {
  /** The full target text the user must type. */
  text: string;
  /** Index of the next character to type (caret position). */
  cursor: number;
  /** Per-character status, length === text.length. */
  entries: CharStatus[];
  /** Total positions where an error occurred (max 1 per position). */
  errorCount: number;
  /** Total characters successfully advanced (correct chars typed). */
  keystrokes: number;
  /** ms timestamp of first keystroke, or null before typing starts. */
  startedAt: number | null;
  /** ms timestamp when cursor reached text.length, or null. */
  completedAt: number | null;
  /**
   * When non-null, the user pressed a wrong key and is stuck at cursor.
   * Contains the last wrong key pressed (shown as ghost overlay).
   * Must press the correct key to advance; Backspace unsticks.
   */
  stuckKey: string | null;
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
