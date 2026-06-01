import { useEffect, useRef, useState } from "preact/hooks";
import {
  applyKeystroke,
  computeStats,
  createState,
} from "../lib/typing-engine";
import type { TypingState } from "../lib/types";
import { LiveStats } from "./LiveStats";

interface TypingAreaProps {
  text: string;
  /** Called once, when the user finishes typing the whole text. */
  onComplete: (state: TypingState) => void;
}

/** True for a single printable character (not a control/named key). */
function isPrintable(key: string): boolean {
  return key.length === 1;
}

export function TypingArea({ text, onComplete }: TypingAreaProps) {
  const [state, setState] = useState<TypingState>(() => createState(text));
  // A ticking clock so live stats (WPM/time) update while typing.
  const [now, setNow] = useState(() => Date.now());
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Reset when the target text changes.
  useEffect(() => {
    setState(createState(text));
  }, [text]);

  // Capture keystrokes globally so the surface needs no focus juggling.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Backspace" && !isPrintable(e.key)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      setState((prev) => {
        const wasComplete = prev.completedAt !== null;
        const next = applyKeystroke(prev, e.key, Date.now());
        if (!wasComplete && next.completedAt !== null) {
          onCompleteRef.current(next);
        }
        return next;
      });
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Drive the live clock until completion.
  useEffect(() => {
    if (state.startedAt === null || state.completedAt !== null) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [state.startedAt, state.completedAt]);

  const stats = computeStats(state, now);

  return (
    <div class="typing-area">
      <LiveStats stats={stats} />
      <p class="typing-text" aria-label="text to type">
        {Array.from(state.text).map((ch, i) => (
          <span
            key={i}
            class="typing-char"
            data-char
            data-status={state.entries[i]}
            data-current={i === state.cursor ? "true" : "false"}
          >
            {ch === "\n" ? "↵\n" : ch}
          </span>
        ))}
      </p>
    </div>
  );
}
