import type { Stats } from "../lib/types";

interface LiveStatsProps {
  stats: Stats;
}

interface StatProps {
  label: string;
  value: string | number;
}

function Stat({ label, value }: StatProps) {
  return (
    <div class="stat">
      <span class="stat-value">{value}</span>
      <span class="stat-label">{label}</span>
    </div>
  );
}

export function LiveStats({ stats }: LiveStatsProps) {
  return (
    <div class="live-stats" role="status" aria-live="polite">
      <Stat label="wpm" value={Math.round(stats.wpm)} />
      <Stat label="precisión" value={`${Math.round(stats.accuracy)}%`} />
      <Stat label="errores" value={stats.errors} />
      <Stat label="tiempo" value={`${stats.elapsedSeconds}s`} />
    </div>
  );
}
