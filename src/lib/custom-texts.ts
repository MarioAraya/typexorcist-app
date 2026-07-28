import type { TextEntry } from "./types";

const CUSTOM_KEY = "textorcist:custom-texts";
const AFFIRMATIONS_KEY = "textorcist:afirmaciones";
const BOXES_KEY = "textorcist:boxes";

/** Safe upper bound per text — keeps the typing view and localStorage well-behaved. */
export const MAX_CHARS = 1000;

export interface TextBox {
  id: string;
  title: string;
  entries: TextEntry[];
}

const DEFAULT_AFFIRMATIONS = [
  "Terminar no es perder la idea, es dejarla existir fuera de mi cabeza",
  "Lo imperfecto y terminado vale más que lo perfecto y guardado",
  "Puedo sentir el impulso de empezar algo nuevo y elegir, igual, seguir con lo que ya tengo entre manos",
  "El aburrimiento de la última etapa es la señal de que estoy cerca, no de que algo salió mal",
  "Una cosa terminada me enseña más que cinco empezadas",
  "Hoy elijo una sola cosa importante y le doy el primer lugar, antes de que aparezca algo nuevo y brillante",
  "No necesito tener todo resuelto para avanzar, solo necesito el próximo paso",
  "Mi valor no depende de cuántos proyectos tengo abiertos, sino de los que dejo cerrados",
  "Puedo notar cuando estoy huyendo hacia lo nuevo, y volver a lo de hoy",
];

function loadJson<T>(storageKey: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson<T>(storageKey: string, value: T): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // storage full — keep in-memory result even if persistence fails
  }
}

/** Strips list-paste noise: leading "1. ", wrapping *markdown bold*, trailing period. */
function stripListFormatting(text: string): string {
  return text
    .replace(/^\s*\d+\.\s*/, "")
    .replace(/^\*+/, "")
    .replace(/\*+$/, "")
    .replace(/\.\s*$/, "")
    .trim();
}

/**
 * Splits raw textarea input into individual texts.
 * - Blank-line-separated blocks (double Enter) are respected as-is — that's
 *   an explicit, deliberate separation.
 * - A single blob with no blank lines but multiple lines (e.g. a numbered
 *   list or one sentence per line pasted from Notion) splits one item per
 *   line, stripping leading "1. ", wrapping *markdown bold*, and the
 *   trailing period.
 */
export function parseCustomTexts(raw: string): string[] {
  const paragraphBlocks = raw
    .split(/\n\s*\n+/)
    .map((block) => block.trim())
    .filter((block) => block.length > 0);

  let blocks: string[];
  if (paragraphBlocks.length > 1) {
    blocks = paragraphBlocks;
  } else {
    const lines = raw
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    blocks = lines.length > 1 ? lines.map(stripListFormatting) : paragraphBlocks;
  }

  return blocks
    .filter((block) => block.length > 0)
    .map((block) => block.slice(0, MAX_CHARS));
}

function makeEntries(blocks: string[], category: string, idPrefix: string, startOrder: number): TextEntry[] {
  return blocks.map((text, i) => ({
    id: `${idPrefix}-${Date.now()}-${i}`,
    boss: text.split("\n")[0].slice(0, 40) || `Texto ${startOrder + i}`,
    order: startOrder + i,
    characterCount: text.length,
    text,
    category,
  }));
}

// ---------- Mis Afirmaciones ----------

/** Loads "Mis Afirmaciones", seeding the default set on first use. */
export function loadAffirmations(): TextEntry[] {
  const existing = loadJson<TextEntry[]>(AFFIRMATIONS_KEY, []);
  if (existing.length > 0) return existing;

  const seeded = makeEntries(DEFAULT_AFFIRMATIONS, "afirmaciones", "afirmacion-default", 1000).map(
    (e, i) => ({ ...e, id: `afirmacion-default-${i}` }),
  );
  saveJson(AFFIRMATIONS_KEY, seeded);
  return seeded;
}

/** Parses raw input, appends the resulting texts to "Mis Afirmaciones", and returns the full list. */
export function addAffirmations(raw: string): TextEntry[] {
  const existing = loadAffirmations();
  const blocks = parseCustomTexts(raw);
  const startOrder = existing.length > 0 ? Math.max(...existing.map((e) => e.order)) + 1 : 1000;
  const updated = [...existing, ...makeEntries(blocks, "afirmaciones", "afirmacion", startOrder)];
  saveJson(AFFIRMATIONS_KEY, updated);
  return updated;
}

/** Removes a single affirmation by id and returns the updated list. */
export function deleteAffirmation(entryId: string): TextEntry[] {
  const updated = loadAffirmations().filter((e) => e.id !== entryId);
  saveJson(AFFIRMATIONS_KEY, updated);
  return updated;
}

// ---------- Cajas de texto (user-defined boxes) ----------

function legacyCustomTexts(): TextEntry[] {
  return loadJson<TextEntry[]>(CUSTOM_KEY, []);
}

/** Loads user boxes. One-time migration from the old flat "Mis Textos" bucket. */
export function loadBoxes(): TextBox[] {
  const boxes = loadJson<TextBox[]>(BOXES_KEY, []);
  if (boxes.length > 0) return boxes;

  const legacy = legacyCustomTexts();
  if (legacy.length === 0) return [];

  const migrated: TextBox[] = [{ id: "box-legacy", title: "Mis Textos", entries: legacy }];
  saveJson(BOXES_KEY, migrated);
  // One-time migration — clear the legacy bucket so an empty `boxes` array
  // (e.g. after the user deletes the migrated box) never re-triggers it.
  try {
    localStorage.removeItem(CUSTOM_KEY);
  } catch {
    // ignore
  }
  return migrated;
}

/** Creates a new box (optionally seeded with texts parsed from raw input). */
export function createBox(title: string, raw?: string): TextBox[] {
  const boxes = loadBoxes();
  const id = `box-${Date.now()}`;
  const blocks = raw ? parseCustomTexts(raw) : [];
  const entries = makeEntries(blocks, title, `${id}-text`, 1000);
  const updated = [...boxes, { id, title, entries }];
  saveJson(BOXES_KEY, updated);
  return updated;
}

/** Parses raw input, appends the resulting texts to the given box, and returns all boxes. */
export function addTextsToBox(boxId: string, raw: string): TextBox[] {
  const boxes = loadBoxes();
  const blocks = parseCustomTexts(raw);
  const updated = boxes.map((box) => {
    if (box.id !== boxId) return box;
    const startOrder = box.entries.length > 0 ? Math.max(...box.entries.map((e) => e.order)) + 1 : 1000;
    return { ...box, entries: [...box.entries, ...makeEntries(blocks, box.title, `${box.id}-text`, startOrder)] };
  });
  saveJson(BOXES_KEY, updated);
  return updated;
}

/** Removes a single text from a box and returns all boxes. */
export function deleteBoxEntry(boxId: string, entryId: string): TextBox[] {
  const updated = loadBoxes().map((box) =>
    box.id === boxId ? { ...box, entries: box.entries.filter((e) => e.id !== entryId) } : box,
  );
  saveJson(BOXES_KEY, updated);
  return updated;
}

/** Deletes an entire box and returns the remaining boxes. */
export function deleteBox(boxId: string): TextBox[] {
  const updated = loadBoxes().filter((box) => box.id !== boxId);
  saveJson(BOXES_KEY, updated);
  return updated;
}
