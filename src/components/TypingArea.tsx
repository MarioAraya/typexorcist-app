import { useEffect, useRef, useState } from "preact/hooks";
import {
  applyKeystroke,
  computeStats,
  createState,
} from "../lib/typing-engine";
import type { TextEntry, TypingState } from "../lib/types";
import type { TextProgress } from "../lib/progress";
import { loadKeyStats, recordKeyError } from "../lib/key-stats";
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
  onSkip?: () => void;
  onOpenSettings?: () => void;
  isLastInGroup?: boolean;
  best?: TextProgress;
  onComplete: (state: TypingState) => void;
}

function isPrintable(key: string): boolean {
  return key.normalize("NFC").length === 1;
}

// Single shared AudioContext, reused for every keystroke sound instead of
// creating one per keypress — a fresh AudioContext per key is expensive and,
// on fast typing or a backgrounded tab, can pile up faster than the browser
// reclaims them (this was the source of a multi-GB memory leak).
let sharedAudioCtx: AudioContext | null = null;
function getAudioCtx(): AudioContext | null {
  try {
    if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
      sharedAudioCtx = new AudioContext();
    }
    if (sharedAudioCtx.state === "suspended") sharedAudioCtx.resume();
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/** Short filtered-noise clack — mimics a mechanical typewriter key strike. */
function playKeySound(): void {
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
    const duration = 0.045;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(2800, ctx.currentTime);
    filter.Q.value = 1.1;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.45, ctx.currentTime);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    // Low percussive thump layered under the noise — gives the click body.
    const thump = ctx.createOscillator();
    thump.type = "square";
    thump.frequency.setValueAtTime(180, ctx.currentTime);
    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(0.3, ctx.currentTime);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);

    noise.start();
    noise.stop(ctx.currentTime + duration);
    thump.start();
    thump.stop(ctx.currentTime + duration);
  } catch {
    // AudioContext unavailable (e.g. test env) — silently ignore
  }
}

/** Slow, low-pitch buzz — signals a wrong key. */
function playStuckSound(): void {
  const ctx = getAudioCtx();
  if (!ctx) return;
  try {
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
  } catch {
    // AudioContext unavailable (e.g. test env) — silently ignore
  }
}

export function TypingArea({ text, entry, siblings, catalog, onJumpTo, onBack, onSkip, onOpenSettings, isLastInGroup, best, onComplete }: TypingAreaProps) {
  const [state, setState] = useState<TypingState>(() => createState(text));
  const [now, setNow] = useState(() => Date.now());
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [focused, setFocused] = useState(true);
  const [keyErrorCounts, setKeyErrorCounts] = useState<Record<string, number>>(
    () => loadKeyStats().errors,
  );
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
        if (expected !== undefined) {
          recordKeyError(expected, key);
          setKeyErrorCounts(loadKeyStats().errors);
        }
      } else if (next.cursor > prev.cursor && loadSettings().keySoundEnabled) {
        playKeySound();
      }
      if (!wasComplete && next.completedAt !== null) onCompleteRef.current(next);
      return next;
    });
  });

  // Hidden input: captures ALL character input including dead-key composed chars (á é ó ú ñ).
  // Dead-key sequences (´ + vowel) go through the standard CompositionEvent API —
  // compositionstart/compositionend — which both Chrome and Safari support, unlike the
  // "insertCompositionText" InputEvent.inputType, which Safari doesn't reliably report.
  // While composing we ignore "input" events entirely and act only on compositionend,
  // which carries the final composed character in e.data.
  useEffect(() => {
    const input = hiddenInputRef.current;
    if (!input) return;

    let composing = false;

    function onHiddenKeyDown(e: KeyboardEvent) {
      if (e.key === "Enter") {
        e.preventDefault(); // prevent form submission
        if (focusedRef.current) dispatchKeyRef.current("\n");
      }
    }

    function onCompositionStart() {
      composing = true;
    }

    function onCompositionEnd(e: CompositionEvent) {
      composing = false;
      input!.value = "";
      if (!e.data) return;
      const char = e.data.normalize("NFC");
      if (isPrintable(char) && focusedRef.current) dispatchKeyRef.current(char);
    }

    function onHiddenInput(e: Event) {
      const ie = e as InputEvent;
      if (composing || ie.isComposing) return; // wait for compositionend
      input!.value = "";
      if (!focusedRef.current) return;
      if (ie.inputType === "deleteContentBackward") {
        dispatchKeyRef.current("Backspace");
      } else if (ie.inputType === "insertText" && ie.data) {
        const char = ie.data.normalize("NFC");
        if (isPrintable(char)) dispatchKeyRef.current(char);
      }
    }

    input.addEventListener("keydown", onHiddenKeyDown);
    input.addEventListener("compositionstart", onCompositionStart);
    input.addEventListener("compositionend", onCompositionEnd);
    input.addEventListener("input", onHiddenInput);
    return () => {
      input.removeEventListener("keydown", onHiddenKeyDown);
      input.removeEventListener("compositionstart", onCompositionStart);
      input.removeEventListener("compositionend", onCompositionEnd);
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

  function handleRestart() {
    if (hiddenInputRef.current) hiddenInputRef.current.value = "";
    setState(createState(text));
    setFocused(true);
    requestAnimationFrame(() => hiddenInputRef.current?.focus());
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
              ← volver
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
          <div class="typing-right">
            <div class="typing-right-top">
              <button
                class="btn btn-ghost typing-action"
                type="button"
                onClick={handleRestart}
                title="Reiniciar este texto"
              >
                ↻ reiniciar
              </button>
              {onSkip && (
                <button
                  class="btn btn-ghost typing-action"
                  type="button"
                  onClick={onSkip}
                  title={
                    isLastInGroup
                      ? "Último texto — saltar repite desde el inicio"
                      : "Saltar al siguiente texto"
                  }
                >
                  ⏭ siguiente
                </button>
              )}
              <LiveStats stats={stats} />
              {onOpenSettings && (
                <button
                  class="btn btn-ghost settings-btn"
                  type="button"
                  onClick={onOpenSettings}
                  aria-label="Configuración"
                  title="Configuración"
                >
                  ⚙
                </button>
              )}
            </div>
            {isLastInGroup && (
              <p class="last-in-group-notice last-in-group-notice--inline">
                🔁 último texto — repite desde el inicio
              </p>
            )}
            {best && (
              <p class="best-reference">
                Mejor: {best.wpm} wpm · {best.accuracy}% · {best.errors ?? "—"} err · {best.timeSeconds ?? "—"}s
              </p>
            )}
          </div>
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
          <Keyboard expectedKey={expectedKey} pressedKey={pressedKey} errorCounts={keyErrorCounts} />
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
