import { useEffect, useRef, useState } from "preact/hooks";
import { computeStats } from "../lib/typing-engine";
import { loadKeyStats, topConfusions } from "../lib/key-stats";
import type { TextEntry, TypingState } from "../lib/types";
import type { TextProgress } from "../lib/progress";
import { Keyboard } from "./Keyboard";
import { isFavorite, toggleFavorite } from "../lib/favorites";

const AUTO_ADVANCE_SECS = 10;
const RING_R = 18;
const RING_CIRC = 2 * Math.PI * RING_R;

interface ResultsProps {
  entry: TextEntry;
  nextEntry: TextEntry;
  isLastInGroup?: boolean;
  state: TypingState;
  previousBest?: TextProgress;
  onRestart: () => void;
  onNext: () => void;
  onBack: () => void;
}

interface Delta {
  text: string;
  good: boolean;
}

function computeDelta(current: number, previous: number | undefined, lowerIsBetter = false): Delta | null {
  if (previous === undefined || Number.isNaN(previous)) return null;
  const diff = current - previous;
  if (diff === 0) return { text: "±0", good: true };
  const good = lowerIsBetter ? diff < 0 : diff > 0;
  return { text: diff > 0 ? `+${diff}` : `${diff}`, good };
}

function DeltaBadge({ delta }: { delta: Delta }) {
  return (
    <span class={`result-delta${delta.good ? " result-delta--good" : " result-delta--bad"}`}>
      {delta.text}
    </span>
  );
}

/** Animates 0 → target with ease-out; jumps straight to target under reduced motion. */
function useCountUp(target: number, durationMs = 700): number {
  const [value, setValue] = useState(() => (prefersReducedMotion() ? target : 0));
  useEffect(() => {
    if (prefersReducedMotion()) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / durationMs);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return value;
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

const STRONG_DELTA = 8;

function statClass(delta: Delta | null): string {
  if (!delta || !delta.good || delta.text === "±0") return "result-stat";
  const magnitude = Math.abs(Number.parseFloat(delta.text));
  if (magnitude >= STRONG_DELTA) return "result-stat result-stat--strong-positive";
  return "result-stat result-stat--positive";
}

export function Results({ entry, nextEntry, isLastInGroup, state, previousBest, onRestart, onNext, onBack }: ResultsProps) {
  const stats = computeStats(state, state.completedAt ?? Date.now());
  const wpm = Math.round(stats.wpm);
  const accuracy = Math.round(stats.accuracy);
  const wpmDelta = previousBest ? computeDelta(wpm, previousBest.wpm) : null;
  const accDelta = previousBest ? computeDelta(accuracy, previousBest.accuracy) : null;
  const errDelta = previousBest ? computeDelta(stats.errors, previousBest.errors, true) : null;
  const timeDelta = previousBest ? computeDelta(stats.elapsedSeconds, previousBest.timeSeconds, true) : null;
  const wpmShown = useCountUp(wpm);
  const accShown = useCountUp(accuracy);
  const errShown = useCountUp(stats.errors);
  const timeShown = useCountUp(stats.elapsedSeconds);
  const [secs, setSecs] = useState(AUTO_ADVANCE_SECS);
  const [paused, setPaused] = useState(false);
  const [keyStats] = useState(() => loadKeyStats());
  const hasKeyStats = Object.keys(keyStats.errors).length > 0;
  const [favorite, setFavorite] = useState(() => isFavorite(entry.id));
  const [favPulse, setFavPulse] = useState(0);
  const toggleFavRef = useRef(() => {});
  toggleFavRef.current = () => {
    setFavorite(toggleFavorite(entry.id).includes(entry.id));
    setFavPulse((n) => n + 1);
  };
  const onNextRef = useRef(onNext);
  onNextRef.current = onNext;
  const onRestartRef = useRef(onRestart);
  onRestartRef.current = onRestart;

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.target as HTMLElement).tagName === "BUTTON") return;
      if (e.code === "Space") {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.code === "Enter") {
        e.preventDefault();
        onNextRef.current();
      } else if (e.code === "KeyF" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        toggleFavRef.current();
      } else if (e.code === "KeyR" || e.code === "Backspace") {
        e.preventDefault();
        onRestartRef.current();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => {
      setSecs((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          onNextRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [paused]);

  const progress = secs / AUTO_ADVANCE_SECS; // 1 → 0
  const dashOffset = RING_CIRC * (1 - progress);

  return (
    <div class="results">
      <div class="results-title-row">
        <h2 class="results-title">{entry.text}</h2>
        <button
          key={favPulse}
          class={`fav-btn${favorite ? " fav-btn--on" : ""}${favPulse ? " fav-btn--pulse" : ""}`}
          type="button"
          onClick={() => toggleFavRef.current()}
          // Keep focus off the button so Enter/Space keep driving the auto-advance.
          onMouseDown={(e) => e.preventDefault()}
          aria-pressed={favorite}
          aria-label={favorite ? "Quitar de favoritos (F)" : "Agregar a favoritos (F)"}
          title={favorite ? "Quitar de favoritos (F)" : "Agregar a favoritos (F)"}
        >
          <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
            <path
              d="M12 3.2l2.7 5.5 6 .9-4.35 4.25 1 6L12 17l-5.35 2.85 1-6L3.3 9.6l6-.9L12 3.2z"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
      {isLastInGroup && (
        <p class="last-in-group-notice">
          🔁 Último texto de esta caja/categoría — el siguiente repite desde el inicio
        </p>
      )}
      <div class="results-grid">
        <div class={statClass(wpmDelta)}>
          <span class="result-value">{wpmShown}</span>
          <span class="result-label">wpm</span>
          {wpmDelta && <DeltaBadge delta={wpmDelta} />}
        </div>
        <div class={statClass(accDelta)}>
          <span class="result-value">{accShown}%</span>
          <span class="result-label">precisión</span>
          {accDelta && <DeltaBadge delta={accDelta} />}
        </div>
        <div class={statClass(errDelta)}>
          <span class="result-value">{errShown}</span>
          <span class="result-label">errores</span>
          {errDelta && <DeltaBadge delta={errDelta} />}
        </div>
        <div class={statClass(timeDelta)}>
          <span class="result-value">{timeShown}s</span>
          <span class="result-label">tiempo</span>
          {timeDelta && <DeltaBadge delta={timeDelta} />}
        </div>
      </div>

      {hasKeyStats && (
        <div class="results-heatmap">
          <p class="results-heatmap-title">Tus letras más difíciles</p>
          <Keyboard
            expectedKey={null}
            pressedKey={null}
            errorCounts={keyStats.errors}
            confusions={topConfusions(keyStats, 8)}
          />
        </div>
      )}

      <div class="results-actions">
        <button class="btn btn-primary" type="button" onClick={onRestart}>
          Reintentar
        </button>
        <button class="btn btn-next" type="button" onClick={onNext}>
          <span class="btn-next-label">
            <svg
              class="countdown-ring"
              viewBox="0 0 44 44"
              role="button"
              aria-label={paused ? "Reanudar auto-avance" : "Pausar auto-avance"}
              onClick={(e) => {
                e.stopPropagation();
                setPaused((p) => !p);
              }}
            >
              <circle cx="22" cy="22" r={RING_R} class="ring-track" />
              {!paused && (
                <circle
                  cx="22"
                  cy="22"
                  r={RING_R}
                  class="ring-progress"
                  stroke-dasharray={RING_CIRC}
                  stroke-dashoffset={dashOffset}
                />
              )}
              {paused ? (
                <text x="22" y="27" class="ring-text">▶</text>
              ) : (
                <text x="22" y="27" class="ring-text">{secs}</text>
              )}
            </svg>
            Siguiente — {nextEntry.boss}
          </span>
        </button>
        <button class="btn" type="button" onClick={onBack}>
          Elegir otra
        </button>
      </div>
      <p class="results-hint">ESPACIO pausa/reanuda el avance automático · ENTER va a la siguiente lección · R o Backspace repite · F favorito</p>
    </div>
  );
}
