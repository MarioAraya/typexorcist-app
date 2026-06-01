import { computeStats } from "../lib/typing-engine";
import type { TextEntry, TypingState } from "../lib/types";

interface ResultsProps {
  entry: TextEntry;
  state: TypingState;
  onRestart: () => void;
  onBack: () => void;
}

export function Results({ entry, state, onRestart, onBack }: ResultsProps) {
  // completedAt is set on a finished run; fall back to now defensively.
  const stats = computeStats(state, state.completedAt ?? Date.now());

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
      <div class="results-actions">
        <button class="btn btn-primary" type="button" onClick={onRestart}>
          Retry
        </button>
        <button class="btn" type="button" onClick={onBack}>
          Pick another
        </button>
      </div>
    </div>
  );
}
