import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import {
  applyKeystroke,
  computeStats,
  createState,
} from "../lib/typing-engine";
import type { TextEntry, TypingState } from "../lib/types";
import type { TextProgress } from "../lib/progress";
import { loadKeyStats, recordKeyError } from "../lib/key-stats";
import { loadSettings } from "../lib/settings";
import { useSettings } from "../lib/use-settings";
import { keyKindFor, playErrorSound, playKeySound } from "../lib/sounds";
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
  /** True while an overlay (settings modal) owns the keyboard. */
  suspended?: boolean;
  isLastInGroup?: boolean;
  best?: TextProgress;
  onComplete: (state: TypingState) => void;
}

function isPrintable(key: string): boolean {
  return key.normalize("NFC").length === 1;
}

export function TypingArea({ text, entry, siblings, catalog, onJumpTo, onBack, onSkip, onOpenSettings, suspended = false, isLastInGroup, best, onComplete }: TypingAreaProps) {
  const [state, setState] = useState<TypingState>(() => createState(text));
  const [now, setNow] = useState(() => Date.now());
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [focused, setFocused] = useState(true);
  const [keyErrorCounts, setKeyErrorCounts] = useState<Record<string, number>>(
    () => loadKeyStats().errors,
  );
  const settings = useSettings();
  const [typingActive, setTypingActive] = useState(false);
  const typingIdleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const markTypingRef = useRef(() => {
    setTypingActive(true);
    if (typingIdleTimer.current) clearTimeout(typingIdleTimer.current);
    typingIdleTimer.current = setTimeout(() => setTypingActive(false), 700);
  });
  useEffect(() => () => {
    if (typingIdleTimer.current) clearTimeout(typingIdleTimer.current);
  }, []);
  const textRef = useRef<HTMLParagraphElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const prevStuckKey = useRef<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hiddenInputRef = useRef<HTMLInputElement>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const focusedRef = useRef(focused);
  focusedRef.current = focused && !suspended;
  const suspendedRef = useRef(suspended);
  suspendedRef.current = suspended;

  // An overlay took the keyboard: pause a running session and release focus;
  // give it back when the overlay closes.
  useEffect(() => {
    if (suspended) {
      const s = stateRef.current;
      if (s.startedAt !== null && s.completedAt === null) setFocused(false);
      hiddenInputRef.current?.blur();
    } else if (focused) {
      requestAnimationFrame(() => hiddenInputRef.current?.focus());
    }
  }, [suspended]);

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
      const st = loadSettings();
      if (st.errorSoundEnabled) playErrorSound(st.soundVolume);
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
      } else if (next.cursor > prev.cursor) {
        const st = loadSettings();
        if (st.keySound !== "off") playKeySound(st.keySound, keyKindFor(prev.text[prev.cursor] ?? ""), st.soundVolume);
      }
      if (next.cursor !== prev.cursor) markTypingRef.current();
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
      if (suspendedRef.current) return;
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

  useEffect(() => {
    const onResize = () => setNow(Date.now());
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // Smooth caret: one absolutely-positioned bar that glides to the current char.
  useLayoutEffect(() => {
    const textEl = textRef.current;
    const caret = caretRef.current;
    if (!textEl || !caret) return;
    const chars = textEl.querySelectorAll<HTMLElement>("[data-char]");
    const target = chars[state.cursor];
    if (!target) {
      caret.style.opacity = "0";
      return;
    }
    caret.style.opacity = "";
    caret.style.height = `${target.offsetHeight * 0.8}px`;
    caret.style.transform = `translate(${target.offsetLeft - 1}px, ${target.offsetTop + target.offsetHeight * 0.1}px)`;
  });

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

  const focusDim = settings.focusMode && gameInProgress && focused;

  return (
    <div
      class={`typing-area${focusDim ? " typing-area--focus" : ""}${typingActive ? " typing-area--active" : ""}`}
      ref={containerRef}
    >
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
      {onOpenSettings && (
        <button
          class="floating-settings"
          type="button"
          onClick={onOpenSettings}
          aria-label="Configuración"
          title="Configuración"
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.3 7.3 0 0 0-2-1.2L14.5 3h-4l-.4 2.6a7.3 7.3 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.3 7.3 0 0 0 2 1.2l.4 2.6h4l.4-2.6a7.3 7.3 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2Z"
            />
          </svg>
        </button>
      )}
      {entry && (
        <header class="typing-header dim-on-focus">
          <div class="typing-header-row">
            {onBack && (
              <button class="btn btn-ghost back-btn" type="button" onClick={onBack}>
                ← volver
              </button>
            )}
            <div class="typing-title">
              <span class="typing-title-category">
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
              </span>
              <span class="typing-title-entry" title={entry.boss}>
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
              </span>
            </div>
            <div class="typing-actions">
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
            </div>
          </div>
          <div class="typing-stats-bar">
            <LiveStats stats={stats} />
            {best && (
              <p class="best-reference">
                <span class="best-reference-label">mejor</span> {best.wpm} wpm · {best.accuracy}% ·{" "}
                {best.errors ?? "—"} err · {best.timeSeconds ?? "—"}s
              </p>
            )}
          </div>
          {isLastInGroup && (
            <p class="last-in-group-notice last-in-group-notice--inline">
              🔁 último texto — repite desde el inicio
            </p>
          )}
        </header>
      )}
      <div class="typing-content">
        <DraggablePanel id="typing-text">
          <p class="typing-text" aria-label="texto a escribir" ref={textRef}>
            <span class="caret" ref={caretRef} aria-hidden="true" />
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
          <div class="dim-on-focus">
            <Keyboard
              expectedKey={expectedKey}
              pressedKey={pressedKey}
              errorCounts={settings.heatmapWhileTyping ? keyErrorCounts : undefined}
            />
          </div>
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
