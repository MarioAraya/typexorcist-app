import { useEffect, useRef, useState } from "preact/hooks";
import {
  applyKeystroke,
  computeStats,
  createState,
} from "../lib/typing-engine";
import type { TextEntry, TypingState } from "../lib/types";
import { LiveStats } from "./LiveStats";
import { Keyboard } from "./Keyboard";
import { DraggablePanel } from "./DraggablePanel";

const CATEGORY_LABELS: Record<string, string> = {
  verse: "The Textorcist",
  dev: "Dev Corporate World",
};

interface TypingAreaProps {
  text: string;
  entry?: TextEntry;
  onBack?: () => void;
  onComplete: (state: TypingState) => void;
}

function isPrintable(key: string): boolean {
  return key.normalize("NFC").length === 1;
}

/** Slow, low-pitch buzz — signals a wrong key. */
function playStuckSound(): void {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(65, ctx.currentTime);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
    osc.onended = () => ctx.close();
  } catch {
    // AudioContext unavailable (e.g. test env) — silently ignore
  }
}

export function TypingArea({ text, entry, onBack, onComplete }: TypingAreaProps) {
  const [state, setState] = useState<TypingState>(() => createState(text));
  const [now, setNow] = useState(() => Date.now());
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [focused, setFocused] = useState(true);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const prevStuckKey = useRef<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const focusedRef = useRef(focused);
  focusedRef.current = focused;

  useEffect(() => {
    setState(createState(text));
    setFocused(true);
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
      setPressedKey(e.key);
      if (!focusedRef.current) {
        if (e.key === "Enter") {
          setFocused(true);
          e.preventDefault();
        }
        return;
      }
      if (e.key !== "Backspace" && e.key !== "Enter" && !isPrintable(e.key)) return;
      if (e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      const engineKey = e.key === "Enter" ? "\n" : e.key.normalize("NFC");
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

  // Freeze timer when paused
  useEffect(() => {
    if (state.startedAt === null || state.completedAt !== null || !focused) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [state.startedAt, state.completedAt, focused]);

  // Pause when click lands outside the typing area
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (!containerRef.current) return;
      if (containerRef.current.contains(e.target as Node)) return;
      const s = stateRef.current;
      if (s.startedAt !== null && s.completedAt === null) {
        setFocused(false);
      }
    }
    // capture phase so we see the click before any target handler
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // Pause when window loses focus (alt-tab, etc.)
  useEffect(() => {
    function onBlur() {
      const s = stateRef.current;
      if (s.startedAt !== null && s.completedAt === null) {
        setFocused(false);
      }
    }
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, []);

  const stats = computeStats(state, now);
  const expectedKey = state.text[state.cursor] ?? null;

  const categoryLabel = entry
    ? (CATEGORY_LABELS[entry.category ?? "verse"] ?? entry.category ?? "")
    : null;

  const gameInProgress = state.startedAt !== null && state.completedAt === null;
  const paused = !focused && gameInProgress;

  return (
    <div class="typing-area" ref={containerRef}>
      {entry && (
        <div class="typing-header">
          {onBack && (
            <button class="btn btn-ghost back-btn" type="button" onClick={onBack}>
              ← back
            </button>
          )}
          <p class="typing-title">
            {categoryLabel} — {entry.boss}
          </p>
        </div>
      )}
      <LiveStats stats={stats} />
      <div class="typing-content">
        <DraggablePanel id="typing-text">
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
        </DraggablePanel>
        <DraggablePanel id="keyboard">
          <Keyboard expectedKey={expectedKey} pressedKey={pressedKey} />
        </DraggablePanel>
        {paused && (
          <div class="pause-overlay" onClick={() => setFocused(true)}>
            <p class="pause-message">
              Haz clic aquí o presiona Enter para continuar
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
