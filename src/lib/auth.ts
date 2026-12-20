import { useEffect, useState } from "preact/hooks";
import { supabase } from "./supabase";
import { syncOnLogin, clearSyncUser, forcePushLocalToRemote } from "./sync";

export interface AuthUser {
  id: string;
  email: string | null;
}

type Listener = (user: AuthUser | null) => void;

const listeners = new Set<Listener>();
let currentUser: AuthUser | null = null;

function toAuthUser(u: { id: string; email?: string | null } | null | undefined): AuthUser | null {
  return u ? { id: u.id, email: u.email ?? null } : null;
}

if (supabase) {
  supabase.auth.onAuthStateChange((_event, session) => {
    currentUser = toAuthUser(session?.user);
    listeners.forEach((fn) => fn(currentUser));
    if (currentUser) {
      syncOnLogin(currentUser.id);
    } else {
      clearSyncUser();
    }
  });
}

export function getCurrentUser(): AuthUser | null {
  return currentUser;
}

function subscribeAuth(fn: Listener): () => void {
  listeners.add(fn);
  fn(currentUser);
  return () => listeners.delete(fn);
}

/** Preact hook: current signed-in user, or null when signed out / Supabase not configured. */
export function useAuth(): AuthUser | null {
  const [user, setUser] = useState<AuthUser | null>(getCurrentUser());
  useEffect(() => subscribeAuth(setUser), []);
  return user;
}

export const authAvailable = supabase !== null;

export async function signUp(email: string, password: string): Promise<void> {
  if (!supabase) throw new Error("Supabase no está configurado");
  const { error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
}

export async function signIn(email: string, password: string): Promise<void> {
  if (!supabase) throw new Error("Supabase no está configurado");
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

/** Overwrites the cloud with this device's localStorage — use to resolve a two-device conflict. */
export async function pushThisDevice(): Promise<void> {
  if (!currentUser) return;
  await forcePushLocalToRemote(currentUser.id);
}

/**
 * Deletes the signed-in account and its cloud data, then signs out.
 * Uses the `delete_account` RPC (supabase/schema.sql); if that function isn't
 * deployed yet, falls back to wiping the user's `user_state` rows so at least
 * no synced data remains. Local (this device) data is left untouched.
 */
export async function deleteAccount(): Promise<"deleted" | "data-only"> {
  if (!supabase || !currentUser) throw new Error("No hay sesión iniciada");
  const userId = currentUser.id;
  clearSyncUser(); // stop mirroring local writes while we tear down
  const { error } = await supabase.rpc("delete_account");
  let result: "deleted" | "data-only" = "deleted";
  if (error) {
    const { error: delError } = await supabase.from("user_state").delete().eq("user_id", userId);
    if (delError) throw delError;
    result = "data-only";
  }
  await supabase.auth.signOut();
  return result;
}
