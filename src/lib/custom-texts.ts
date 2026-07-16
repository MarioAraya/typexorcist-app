import type { TextEntry } from "./types";

const STORAGE_KEY = "textorcist:custom-texts";

/** Safe upper bound per text — keeps the typing view and localStorage well-behaved. */
export const MAX_CHARS = 1000;

export function loadCustomTexts(): TextEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as TextEntry[]) : [];
  } catch {
    return [];
  }
}

/** Splits raw textarea input into individual texts on blank lines (double Enter). */
export function parseCustomTexts(raw: string): string[] {
  return raw
    .split(/\n\s*\n+/)
    .map((block) => block.trim())
    .filter((block) => block.length > 0)
    .map((block) => block.slice(0, MAX_CHARS));
}

/** Parses raw input, appends the resulting texts to storage, and returns the full list. */
export function addCustomTexts(raw: string): TextEntry[] {
  const existing = loadCustomTexts();
  const blocks = parseCustomTexts(raw);
  const startOrder =
    existing.length > 0 ? Math.max(...existing.map((e) => e.order)) + 1 : 1000;

  const additions: TextEntry[] = blocks.map((text, i) => ({
    id: `custom-${Date.now()}-${i}`,
    boss: text.split("\n")[0].slice(0, 40) || `Texto ${existing.length + i + 1}`,
    order: startOrder + i,
    characterCount: text.length,
    text,
    category: "custom",
  }));

  const updated = [...existing, ...additions];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // storage full — keep in-memory result even if persistence fails
  }
  return updated;
}
