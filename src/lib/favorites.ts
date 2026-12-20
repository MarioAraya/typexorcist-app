import { loadJson, saveJson } from "./local-store";

export const FAVORITES_KEY = "textorcist:favorites";

/** Ordered list of favorite entry ids (oldest first). */
export function loadFavorites(): string[] {
  const raw = loadJson<unknown>(FAVORITES_KEY, []);
  return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string") : [];
}

export function isFavorite(id: string): boolean {
  return loadFavorites().includes(id);
}

/** Adds or removes `id`; returns the new list. */
export function toggleFavorite(id: string): string[] {
  const list = loadFavorites();
  const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  saveJson(FAVORITES_KEY, next);
  return next;
}

export function removeFavorite(id: string): string[] {
  const next = loadFavorites().filter((x) => x !== id);
  saveJson(FAVORITES_KEY, next);
  return next;
}

export function reorderFavorite(id: string, direction: "up" | "down"): string[] {
  const list = loadFavorites();
  const i = list.indexOf(id);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  saveJson(FAVORITES_KEY, next);
  return next;
}

/** Moves `id` to sit right before `targetId` (or to the end when targetId is null). */
export function reorderFavoriteTo(id: string, targetId: string | null): string[] {
  const rest = loadFavorites().filter((x) => x !== id);
  const at = targetId === null ? rest.length : rest.indexOf(targetId);
  const next = [...rest.slice(0, at < 0 ? rest.length : at), id, ...rest.slice(at < 0 ? rest.length : at)];
  saveJson(FAVORITES_KEY, next);
  return next;
}
