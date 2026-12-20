/**
 * Pure merge rules used when a device signs in and both it and the cloud
 * already hold data. Goal: never lose anything — union everything, and on a
 * true conflict keep the better/remote value.
 *
 * Trade-off: deletions don't propagate through a merge (something deleted on
 * device A reappears if device B still had it locally at sign-in).
 */
import type { ProgressMap, TextProgress } from "./progress";

type Entry = { id: string };
type Box = { id: string; title: string; entries: Entry[] };

function mergeProgressEntry(a: TextProgress, b: TextProgress): TextProgress {
  return {
    wpm: Math.max(a.wpm, b.wpm),
    accuracy: Math.max(a.accuracy, b.accuracy),
    errors: Math.min(a.errors ?? Infinity, b.errors ?? Infinity),
    timeSeconds: Math.min(a.timeSeconds ?? Infinity, b.timeSeconds ?? Infinity),
    completedAt: Math.max(a.completedAt ?? 0, b.completedAt ?? 0),
  };
}

export function mergeProgress(remote: ProgressMap, local: ProgressMap): ProgressMap {
  const out: ProgressMap = { ...remote };
  for (const [id, l] of Object.entries(local)) {
    out[id] = out[id] ? mergeProgressEntry(out[id], l) : l;
  }
  return out;
}

export function mergeMaxMap(remote: Record<string, number>, local: Record<string, number>): Record<string, number> {
  const out = { ...remote };
  for (const [k, v] of Object.entries(local)) out[k] = Math.max(out[k] ?? -Infinity, v);
  return out;
}

/** Remote order first; local-only items appended. Same id → remote wins. */
export function mergeById<T extends Entry>(remote: T[], local: T[]): T[] {
  const seen = new Set(remote.map((e) => e.id));
  return [...remote, ...local.filter((e) => !seen.has(e.id))];
}

export function mergeBoxes(remote: Box[], local: Box[]): Box[] {
  const localById = new Map(local.map((b) => [b.id, b]));
  const merged = remote.map((rb) => {
    const lb = localById.get(rb.id);
    return lb ? { ...rb, entries: mergeById(rb.entries, lb.entries) } : rb;
  });
  const seen = new Set(remote.map((b) => b.id));
  return [...merged, ...local.filter((b) => !seen.has(b.id))];
}

export function mergeStringList(remote: string[], local: string[]): string[] {
  return [...remote, ...local.filter((x) => !remote.includes(x))];
}

/** Merges one synced localStorage key. Unknown shapes fall back to remote. */
export function mergeKey(key: string, remote: unknown, local: unknown): unknown {
  if (local === undefined || local === null) return remote;
  if (remote === undefined || remote === null) return local;
  const isObj = (v: unknown): v is Record<string, never> => typeof v === "object" && !Array.isArray(v);
  switch (key) {
    case "textorcist:progress":
      return isObj(remote) && isObj(local) ? mergeProgress(remote, local) : remote;
    case "textorcist:group-best":
      return isObj(remote) && isObj(local) ? mergeMaxMap(remote, local) : remote;
    case "textorcist:afirmaciones":
      return Array.isArray(remote) && Array.isArray(local) ? mergeById(remote as Entry[], local as Entry[]) : remote;
    case "textorcist:boxes":
      return Array.isArray(remote) && Array.isArray(local) ? mergeBoxes(remote as Box[], local as Box[]) : remote;
    case "textorcist:favorites":
      return Array.isArray(remote) && Array.isArray(local)
        ? mergeStringList(remote as string[], local as string[])
        : remote;
    default:
      return remote;
  }
}
