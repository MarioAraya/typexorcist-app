import { useEffect, useRef, useState } from "preact/hooks";
import {
  applyKeystroke,
  computeStats,
  createState,
} from "../lib/typing-engine";
import type { TypingState } from "../lib/types";
import { LiveStats } from "./LiveStats";
import { Keyboard } from "./Keyboard";

interface TypingAreaProps {
  text: string;
  onComplete: (state: TypingState) => void;
}

function isPrintable(key: string): boolean {
  return key.length === 1;
}

/** Short buzz via Web Audio API — no deps, no files needed. */
function playStuckSound(): void {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(130, ctx.currentTime);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
    osc.onended = () => ctx.close();
  } catch {
    // AudioContext unavailable (e.g. test env) — silently ignore
  }
}

export function TypingArea({ text, onComplete }: TypingAreaProps) {
  const [state, setState] = useState<TypingState>(() => createState(text));
  const [now, setNow] = useState(() => Date.now());
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const prevStuckKey = useRef<string | null>(null);

  useEffect(() => {
    setState(createState(text));
  }, [text]);

  // Play sound whenever stuckKey transitions to a new non-null value
  useEffect(() => {
    const prev = prevStuckKey.current;
    prevStuckKey.current = state.stuckKey;
    if (state.stuckKey !== null && state.stuckKey !== prev) {
      playStuckSound();
    }
  }, [state.stuckKey]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Backspace" && e.key !== "Enter" && !isPrintable(e.key)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      const engineKey = e.key === "Enter" ? "\n" : e.key;
      setPressedKey(e.key);
      setState((prev) => {
        const wasComplete = prev.completedAt !== null;
        const next = applyKeystroke(prev, engineKey, Date.now());
        if (!wasComplete && next.completedAt !== null) {
          onCompleteRef.current(next);
        }
        return next;
      });
    }
    function onKeyUp() {
      setPressedKey(null);
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  useEffect(() => {
    if (state.startedAt === null || state.completedAt !== null) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [state.startedAt, state.completedAt]);

  const stats = computeStats(state, now);
  const expectedKey = state.text[state.cursor] ?? null;

  return (
    <div class="typing-area">
      <LiveStats stats={stats} />
      <p class="typing-text" aria-label="text to type">
        {Array.from(state.text).map((ch, i) => {
          const isStuck = i === state.cursor && state.stuckKey !== null;
          return (
            <span
              key={i}
              class="typing-char"
              data-char
              data-status={state.entries[i]}
              data-current={i === state.cursor ? "true" : "false"}
              data-stuck={isStuck ? "true" : "false"}
            >
              {ch === "\n" ? "↵\n" : ch}
              {isStuck && (
                <span class="ghost-key" aria-hidden="true">
                  {state.stuckKey}
                </span>
              )}
            </span>
          );
        })}
      </p>
      <Keyboard expectedKey={expectedKey} pressedKey={pressedKey} />
    </div>
  );
}
