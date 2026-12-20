import { supabase } from "./supabase";
import { setChangeListener } from "./local-store";

const SYNCED_KEYS = [
  "textorcist:progress",
  "textorcist:group-best",
  "textorcist:boxes",
  "textorcist:afirmaciones",
  "textorcist:last-entry",
  "textorcist:favorites",
] as const;

let currentUserId: string | null = null;

const completeListeners = new Set<() => void>();

/** Notified after first-login push/pull finishes, so views can reload from localStorage. */
export function onSyncComplete(fn: () => void): () => void {
  completeListeners.add(fn);
  return () => completeListeners.delete(fn);
}

async function upsertKey(userId: string, key: string, value: unknown): Promise<void> {
  if (!supabase) return;
  await supabase.from("user_state").upsert({ user_id: userId, key, value, updated_at: new Date().toISOString() });
}

async function pushLocalToRemote(userId: string): Promise<void> {
  for (const key of SYNCED_KEYS) {
    const raw = localStorage.getItem(key);
    if (raw === null) continue;
    await upsertKey(userId, key, JSON.parse(raw));
  }
}

async function pullRemoteToLocal(userId: string): Promise<void> {
  if (!supabase) return;
  const { data } = await supabase.from("user_state").select("key,value").eq("user_id", userId);
  for (const row of data ?? []) {
    localStorage.setItem(row.key, JSON.stringify(row.value));
  }
}

/**
 * Called once per sign-in. First login for this account (no remote rows yet):
 * uploads whatever is in localStorage. Any later login: remote is the source
 * of truth and overwrites local (keeps devices in sync).
 */
export async function syncOnLogin(userId: string): Promise<void> {
  currentUserId = userId;
  if (!supabase) return;
  const { count } = await supabase
    .from("user_state")
    .select("key", { count: "exact", head: true })
    .eq("user_id", userId);

  if (!count) {
    await pushLocalToRemote(userId);
  } else {
    await pullRemoteToLocal(userId);
  }
  completeListeners.forEach((fn) => fn());
}

export function clearSyncUser(): void {
  currentUserId = null;
}

/** Manual escape hatch: overwrites the cloud with this device's localStorage, no merge. */
export async function forcePushLocalToRemote(userId: string): Promise<void> {
  await pushLocalToRemote(userId);
}

setChangeListener((key, value) => {
  if (currentUserId) upsertKey(currentUserId, key, value).catch(() => {});
});
