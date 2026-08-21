import type { TextEntry } from "../lib/types";
import type { ProgressMap } from "../lib/progress";

interface GroupSummaryProps {
  label: string;
  entries: TextEntry[];
  progress: ProgressMap;
  avgWpm: number;
  avgAccuracy: number;
  best: number;
  isNewBest: boolean;
  onContinue: () => void;
  onBack: () => void;
}

export function GroupSummary({
  label,
  entries,
  progress,
  avgWpm,
  avgAccuracy,
  best,
  isNewBest,
  onContinue,
  onBack,
}: GroupSummaryProps) {
  return (
    <div class="results group-summary">
      <h2 class="results-title">✅ {label} — completa</h2>
      {isNewBest && <p class="last-in-group-notice">🏆 ¡Nuevo puntaje máximo!</p>}

      <div class="results-grid group-summary-grid">
        <div class="result-stat">
          <span class="result-value">{avgWpm}</span>
          <span class="result-label">wpm promedio</span>
        </div>
        <div class="result-stat">
          <span class="result-value">{avgAccuracy}%</span>
          <span class="result-label">accuracy promedio</span>
        </div>
        <div class="result-stat">
          <span class="result-value">{best}</span>
          <span class="result-label">puntaje máximo</span>
        </div>
      </div>

      <ul class="group-summary-list">
        {entries.map((entry) => (
          <li key={entry.id} class="group-summary-row">
            <span class="group-summary-name">{entry.boss}</span>
            <span class="group-summary-stats">
              <span>{progress[entry.id]?.wpm ?? "—"} wpm</span>
              <span>{progress[entry.id]?.accuracy ?? "—"}%</span>
            </span>
          </li>
        ))}
      </ul>

      <div class="results-actions">
        <button class="btn" type="button" onClick={onBack}>
          Pick another
        </button>
        <button class="btn btn-primary" type="button" onClick={onContinue}>
          Repetir desde el inicio
        </button>
      </div>
    </div>
  );
}
