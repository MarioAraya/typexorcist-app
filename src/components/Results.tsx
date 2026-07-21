import { useEffect, useRef, useState } from "preact/hooks";
import { computeStats } from "../lib/typing-engine";
import { loadKeyStats, topConfusions } from "../lib/key-stats";
import type { TextEntry, TypingState } from "../lib/types";
import { Keyboard } from "./Keyboard";

const AUTO_ADVANCE_SECS = 10;
const RING_R = 18;
const RING_CIRC = 2 * Math.PI * RING_R;

interface ResultsProps {
  entry: TextEntry;
  nextEntry: TextEntry;
  state: TypingState;
  onRestart: () => void;
  onNext: () => void;
  onBack: () => void;
}

export function Results({ entry, nextEntry, state, onRestart, onNext, onBack }: ResultsProps) {
  const stats = computeStats(state, state.completedAt ?? Date.now());
  const [secs, setSecs] = useState(AUTO_ADVANCE_SECS);
  const [paused, setPaused] = useState(false);
  const [keyStats] = useState(() => loadKeyStats());
  const hasKeyStats = Object.keys(keyStats.errors).length > 0;
  const onNextRef = useRef(onNext);
  onNextRef.current = onNext;

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.target as HTMLElement).tagName === "BUTTON") return;
      if (e.code === "Space") {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.code === "Enter") {
        e.preventDefault();
        onNextRef.current();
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
      <h2 class="results-title">{entry.boss} — exorcised</h2>
      <div class="results-grid">
        <div class="result-stat">
          <span class="result-value">{Math.round(stats.wpm)}</span>
          <span class="result-label">wpm</span>
        </div>
        <div class="result-stat">
          <span class="result-value">{Math.round(stats.accuracy)}%</span>
          <span class="result-label">accuracy</span>
        </div>
        <div class="result-stat">
          <span class="result-value">{stats.errors}</span>
          <span class="result-label">errors</span>
        </div>
        <div class="result-stat">
          <span class="result-value">{stats.elapsedSeconds}s</span>
          <span class="result-label">time</span>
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
          Retry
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
          Pick another
        </button>
      </div>
      <p class="results-hint">SPACE pausa/reanuda el avance automático · ENTER va a la siguiente lección</p>
    </div>
  );
}
