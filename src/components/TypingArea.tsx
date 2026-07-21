import { useEffect, useRef, useState } from "preact/hooks";
import {
  applyKeystroke,
  computeStats,
  createState,
} from "../lib/typing-engine";
import type { TextEntry, TypingState } from "../lib/types";
import { recordKeyError } from "../lib/key-stats";
import { loadSettings } from "../lib/settings";
import { CATEGORY_LABELS } from "../lib/categories";
import { LiveStats } from "./LiveStats";
import { Keyboard } from "./Keyboard";
import { DraggablePanel } from "./DraggablePanel";

interface TypingAreaProps {
  text: string;
  entry?: TextEntry;
  siblings?: TextEntry[];
  catalog?: TextEntry[];
  onJumpTo?: (entry: TextEntry) => void;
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
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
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

export function TypingArea({ text, entry, siblings, catalog, onJumpTo, onBack, onComplete }: TypingAreaProps) {
  const [state, setState] = useState<TypingState>(() => createState(text));
  const [now, setNow] = useState(() => Date.now());
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [focused, setFocused] = useState(true);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const prevStuckKey = useRef<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hiddenInputRef = useRef<HTMLInputElement>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const focusedRef = useRef(focused);
  focusedRef.current = focused;

  useEffect(() => {
    setState(createState(text));
    setFocused(true);
  }, [text]);

  // Keep hidden input focused when game is active
  useEffect(() => {
    if (focused) {
      hiddenInputRef.current?.focus();
    } else {
      hiddenInputRef.current?.blur();
    }
  }, [focused]);

  // Play sound whenever stuckKey transitions to a new non-null value
  useEffect(() => {
    const prev = prevStuckKey.current;
    prevStuckKey.current = state.stuckKey;
    if (state.stuckKey !== null && state.stuckKey !== prev) {
      if (loadSettings().errorSoundEnabled) playStuckSound();
    }
  }, [state.stuckKey]);

  // Stable dispatch fn — setState and onCompleteRef are stable refs
  const dispatchKeyRef = useRef((key: string) => {
    setState((prev) => {
      const wasComplete = prev.completedAt !== null;
      const next = applyKeystroke(prev, key, Date.now());
      if (next.errorCount > prev.errorCount) {
        const expected = prev.text[prev.cursor];
        if (expected !== undefined) recordKeyError(expected, key);
      }
      if (!wasComplete && next.completedAt !== null) onCompleteRef.current(next);
      return next;
    });
  });

  // Hidden input: captures ALL character input including dead-key composed chars (á é ó ú ñ).
  // macOS Chrome fires keydown with the base letter (e.g. "a") for dead-key sequences — the
  // composed character only appears in the input event on a focused editable element.
  useEffect(() => {
    const input = hiddenInputRef.current;
    if (!input) return;

    function onHiddenKeyDown(e: KeyboardEvent) {
      if (e.key === "Enter") {
        e.preventDefault(); // prevent form submission
        if (focusedRef.current) dispatchKeyRef.current("\n");
      }
    }

    function onHiddenInput(e: Event) {
      const ie = e as InputEvent;
      if (ie.inputType === "insertCompositionText") {
        // ´  → bare diacritic placeholder (NFD length = 1): leave in input, wait for next key
        // á  → composed letter (NFD length > 1): dispatch and reset
        if (!ie.data) return;
        const char = ie.data.normalize("NFC");
        if (isPrintable(char) && char.normalize("NFD").length > 1) {
          input!.value = "";
          if (focusedRef.current) dispatchKeyRef.current(char);
        }
        return;
      }
      input!.value = ""; // reset after every non-composition event
      if (!focusedRef.current) return;
      if (ie.inputType === "deleteContentBackward") {
        dispatchKeyRef.current("Backspace");
      } else if (ie.inputType === "insertText" && ie.data) {
        const char = ie.data.normalize("NFC");
        if (isPrintable(char)) dispatchKeyRef.current(char);
      }
    }

    input.addEventListener("keydown", onHiddenKeyDown);
    input.addEventListener("input", onHiddenInput);
    return () => {
      input.removeEventListener("keydown", onHiddenKeyDown);
      input.removeEventListener("input", onHiddenInput);
    };
  }, []);

  // Window keydown: visual state (pressedKey) + pause/resume only.
  // Engine input is handled by the hidden input above.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      setPressedKey(e.key);
      if (!focusedRef.current) {
        if (e.key === "Enter") {
          setFocused(true);
          hiddenInputRef.current?.focus();
          e.preventDefault();
        }
      }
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

  const categories = catalog
    ? [...new Set(catalog.map((e) => e.category ?? "verse"))]
    : [];

  function refocusHiddenInput() {
    // Native <select> keeps DOM focus even after closing without changing
    // value — without this, keystrokes stop reaching the hidden input.
    requestAnimationFrame(() => {
      if (focusedRef.current) hiddenInputRef.current?.focus();
    });
  }

  function handleCategoryChange(e: Event) {
    if (!catalog || !onJumpTo) return;
    const cat = (e.target as HTMLSelectElement).value;
    const pool = catalog
      .filter((x) => (x.category ?? "verse") === cat)
      .sort((a, b) => a.order - b.order);
    if (pool[0]) onJumpTo(pool[0]);
  }

  const gameInProgress = state.startedAt !== null && state.completedAt === null;
  const paused = !focused && gameInProgress;

  return (
    <div class="typing-area" ref={containerRef}>
      {/* Hidden input captures composed chars (á é ó) from dead-key sequences on macOS */}
      <input
        ref={hiddenInputRef}
        type="text"
        style="position:fixed;top:-100px;left:-100px;width:1px;height:1px;opacity:0;"
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck={false}
        tabIndex={-1}
      />
      {entry && (
        <div class="typing-header">
          {onBack && (
            <button class="btn btn-ghost back-btn" type="button" onClick={onBack}>
              ← back
            </button>
          )}
          <p class="typing-title">
            {categories.length > 1 && onJumpTo ? (
              <select
                class="typing-title-select"
                value={entry.category ?? "verse"}
                onChange={handleCategoryChange}
                onBlur={refocusHiddenInput}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat] ?? cat}
                  </option>
                ))}
              </select>
            ) : (
              categoryLabel
            )}
            {" — "}
            {siblings && siblings.length > 1 && onJumpTo ? (
              <select
                class="typing-title-select"
                value={entry.id}
                onChange={(e) => {
                  const id = (e.target as HTMLSelectElement).value;
                  const next = siblings.find((s) => s.id === id);
                  if (next) onJumpTo(next);
                }}
                onBlur={refocusHiddenInput}
              >
                {siblings.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.boss}
                  </option>
                ))}
              </select>
            ) : (
              entry.boss
            )}
          </p>
          <LiveStats stats={stats} />
        </div>
      )}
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
          <div class="pause-overlay" onClick={() => { setFocused(true); hiddenInputRef.current?.focus(); }}>
            <p class="pause-message">
              Haz clic aquí o presiona Enter para continuar
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
