import { useEffect, useRef, useState } from "preact/hooks";
import { computeStats } from "../lib/typing-engine";
import { loadKeyStats, topConfusions } from "../lib/key-stats";
import type { TextEntry, TypingState } from "../lib/types";
import type { TextProgress } from "../lib/progress";
import { Keyboard } from "./Keyboard";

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
  const [secs, setSecs] = useState(AUTO_ADVANCE_SECS);
  const [paused, setPaused] = useState(false);
  const [keyStats] = useState(() => loadKeyStats());
  const hasKeyStats = Object.keys(keyStats.errors).length > 0;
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
      <h2 class="results-title">{entry.text}</h2>
      {isLastInGroup && (
        <p class="last-in-group-notice">
          🔁 Último texto de esta caja/categoría — el siguiente repite desde el inicio
        </p>
      )}
      <div class="results-grid">
        <div class={statClass(wpmDelta)}>
          <span class="result-value">{wpm}</span>
          <span class="result-label">wpm</span>
          {wpmDelta && <DeltaBadge delta={wpmDelta} />}
        </div>
        <div class={statClass(accDelta)}>
          <span class="result-value">{accuracy}%</span>
          <span class="result-label">precisión</span>
          {accDelta && <DeltaBadge delta={accDelta} />}
        </div>
        <div class={statClass(errDelta)}>
          <span class="result-value">{stats.errors}</span>
          <span class="result-label">errores</span>
          {errDelta && <DeltaBadge delta={errDelta} />}
        </div>
        <div class={statClass(timeDelta)}>
          <span class="result-value">{stats.elapsedSeconds}s</span>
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
      <p class="results-hint">ESPACIO pausa/reanuda el avance automático · ENTER va a la siguiente lección · R o Backspace repite</p>
    </div>
  );
}
