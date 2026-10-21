import type { TextEntry } from "./types";
import { loadJson, saveJson } from "./local-store";

const CUSTOM_KEY = "textorcist:custom-texts";
const AFFIRMATIONS_KEY = "textorcist:afirmaciones";
const BOXES_KEY = "textorcist:boxes";
const CATEGORY_EXTRAS_KEY = "textorcist:category-extras";
const CATEGORY_DELETED_KEY = "textorcist:category-deleted";
const CATEGORY_EDITS_KEY = "textorcist:category-edits";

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
export function parseCustomTexts(rawInput: string): string[] {
  const raw = rawInput.normalize("NFC");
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

/** Fixes previously-persisted entries whose text was saved as decomposed unicode (e.g. Notion pastes). */
function normalizeEntries(entries: TextEntry[]): TextEntry[] {
  return entries.map((e) => ({ ...e, text: e.text.normalize("NFC"), boss: e.boss.normalize("NFC") }));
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

/**
 * Swaps the `order` of an entry with its neighbor in the given direction
 * (sorted by order), moving it one slot up or down. No-op at either end.
 */
function moveEntry(entries: TextEntry[], entryId: string, direction: "up" | "down"): TextEntry[] {
  const sorted = [...entries].sort((a, b) => a.order - b.order);
  const index = sorted.findIndex((e) => e.id === entryId);
  if (index === -1) return entries;
  const neighborIndex = direction === "up" ? index - 1 : index + 1;
  if (neighborIndex < 0 || neighborIndex >= sorted.length) return entries;
  const current = sorted[index];
  const neighbor = sorted[neighborIndex];
  return entries.map((e) => {
    if (e.id === current.id) return { ...e, order: neighbor.order };
    if (e.id === neighbor.id) return { ...e, order: current.order };
    return e;
  });
}

/**
 * Moves an entry to sit right before `targetId` (sorted by order) and
 * reassigns every entry's `order` to its new position — used for drag/drop,
 * where the entry can land several slots away in one move.
 *
 * A `targetId` that isn't in the list appends the entry at the end; callers
 * rely on that to express "dropped past the last row".
 */
function moveEntryTo(entries: TextEntry[], entryId: string, targetId: string): TextEntry[] {
  const sorted = [...entries].sort((a, b) => a.order - b.order);
  const fromIndex = sorted.findIndex((e) => e.id === entryId);
  if (fromIndex === -1 || entryId === targetId) return entries;
  const [moved] = sorted.splice(fromIndex, 1);
  const toIndex = sorted.findIndex((e) => e.id === targetId);
  sorted.splice(toIndex === -1 ? sorted.length : toIndex, 0, moved);
  const reindexed = new Map(sorted.map((e, i) => [e.id, i]));
  return entries.map((e) => {
    const newIndex = reindexed.get(e.id);
    return newIndex === undefined ? e : { ...e, order: newIndex };
  });
}

// ---------- Mis Afirmaciones ----------

/** Loads "Mis Afirmaciones", seeding the default set on first use. */
export function loadAffirmations(): TextEntry[] {
  const existing = loadJson<TextEntry[]>(AFFIRMATIONS_KEY, []);
  if (existing.length > 0) return normalizeEntries(existing);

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

/** Moves an affirmation up or down one slot (swaps order with its neighbor) and returns the updated list. */
export function reorderAffirmation(entryId: string, direction: "up" | "down"): TextEntry[] {
  const updated = moveEntry(loadAffirmations(), entryId, direction);
  saveJson(AFFIRMATIONS_KEY, updated);
  return updated;
}

/** Drag/drop: moves an affirmation to sit right before `targetId` and returns the updated list. */
export function reorderAffirmationTo(entryId: string, targetId: string): TextEntry[] {
  const updated = moveEntryTo(loadAffirmations(), entryId, targetId);
  saveJson(AFFIRMATIONS_KEY, updated);
  return updated;
}

/** Edits a single affirmation's text (and derived boss/characterCount) and returns the updated list. */
export function editAffirmation(entryId: string, text: string): TextEntry[] {
  const trimmed = text.trim().slice(0, MAX_CHARS);
  const updated = loadAffirmations().map((e) =>
    e.id === entryId
      ? { ...e, text: trimmed, boss: trimmed.split("\n")[0].slice(0, 40) || e.boss, characterCount: trimmed.length }
      : e,
  );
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
  if (boxes.length > 0) return boxes.map((box) => ({ ...box, entries: normalizeEntries(box.entries) }));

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
  const entries = makeEntries(blocks, id, `${id}-text`, 1000);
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
    return { ...box, entries: [...box.entries, ...makeEntries(blocks, box.id, `${box.id}-text`, startOrder)] };
  });
  saveJson(BOXES_KEY, updated);
  return updated;
}

/** Moves a text within a box up or down one slot (swaps order with its neighbor) and returns all boxes. */
export function reorderBoxEntry(boxId: string, entryId: string, direction: "up" | "down"): TextBox[] {
  const updated = loadBoxes().map((box) =>
    box.id === boxId ? { ...box, entries: moveEntry(box.entries, entryId, direction) } : box,
  );
  saveJson(BOXES_KEY, updated);
  return updated;
}

/** Drag/drop: moves a text within a box to sit right before `targetId` and returns all boxes. */
export function reorderBoxEntryTo(boxId: string, entryId: string, targetId: string): TextBox[] {
  const updated = loadBoxes().map((box) =>
    box.id === boxId ? { ...box, entries: moveEntryTo(box.entries, entryId, targetId) } : box,
  );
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

/** Serializes a box's texts back into the raw, blank-line-separated form used by the "new box" textarea. */
export function boxToRaw(box: TextBox): string {
  return [...box.entries].sort((a, b) => a.order - b.order).map((e) => e.text).join("\n\n");
}

/** Replaces a box's title and texts wholesale (re-parses raw input) and returns all boxes. */
export function replaceBox(boxId: string, title: string, raw: string): TextBox[] {
  const boxes = loadBoxes();
  const blocks = parseCustomTexts(raw);
  const entries = makeEntries(blocks, boxId, `${boxId}-text`, 1000);
  const updated = boxes.map((box) => (box.id === boxId ? { ...box, title, entries } : box));
  saveJson(BOXES_KEY, updated);
  return updated;
}

/** Edits a single text within a box and returns all boxes. */
export function editBoxEntry(boxId: string, entryId: string, text: string): TextBox[] {
  const trimmed = text.trim().slice(0, MAX_CHARS);
  const updated = loadBoxes().map((box) =>
    box.id !== boxId
      ? box
      : {
          ...box,
          entries: box.entries.map((e) =>
            e.id === entryId
              ? { ...e, text: trimmed, boss: trimmed.split("\n")[0].slice(0, 40) || e.boss, characterCount: trimmed.length }
              : e,
          ),
        },
  );
  saveJson(BOXES_KEY, updated);
  return updated;
}

// ---------- Static-category overrides (add/delete on top of texts.json) ----------

function loadCategoryExtras(): Record<string, TextEntry[]> {
  return loadJson(CATEGORY_EXTRAS_KEY, {});
}

function saveCategoryExtras(value: Record<string, TextEntry[]>): void {
  saveJson(CATEGORY_EXTRAS_KEY, value);
}

function loadCategoryDeleted(): Record<string, string[]> {
  return loadJson(CATEGORY_DELETED_KEY, {});
}

function saveCategoryDeleted(value: Record<string, string[]>): void {
  saveJson(CATEGORY_DELETED_KEY, value);
}

/** Per-entry text overrides for built-in (texts.json) entries, keyed by category then entry id. */
function loadCategoryEdits(): Record<string, Record<string, string>> {
  return loadJson(CATEGORY_EDITS_KEY, {});
}

function saveCategoryEdits(value: Record<string, Record<string, string>>): void {
  saveJson(CATEGORY_EDITS_KEY, value);
}

/** Merges static entries for a category with locally-added texts, minus locally-deleted ones, applying any local edits. */
export function getCategoryEntries(category: string, staticEntries: TextEntry[]): TextEntry[] {
  const deleted = new Set(loadCategoryDeleted()[category] ?? []);
  const edits = loadCategoryEdits()[category] ?? {};
  const extras = loadCategoryExtras()[category] ?? [];
  const edited = staticEntries
    .filter((e) => !deleted.has(e.id))
    .map((e) => (edits[e.id] ? { ...e, text: edits[e.id], boss: edits[e.id].split("\n")[0].slice(0, 40) || e.boss, characterCount: edits[e.id].length } : e));
  return [...edited, ...normalizeEntries(extras)];
}

/** Parses raw input, appends the resulting texts as local extras for a static category. */
export function addTextsToCategory(category: string, raw: string): TextEntry[] {
  const extrasMap = loadCategoryExtras();
  const existing = extrasMap[category] ?? [];
  const blocks = parseCustomTexts(raw);
  const startOrder = existing.length > 0 ? Math.max(...existing.map((e) => e.order)) + 1 : 5000;
  const updated = [...existing, ...makeEntries(blocks, category, `${category}-extra`, startOrder)];
  extrasMap[category] = updated;
  saveCategoryExtras(extrasMap);
  return updated;
}

/**
 * Moves a locally-added extra up or down one slot within its category.
 * Built-in entries keep the fixed order from texts.json — this is a no-op for them.
 */
export function reorderCategoryEntry(category: string, entryId: string, direction: "up" | "down"): TextEntry[] {
  const extrasMap = loadCategoryExtras();
  const extras = extrasMap[category] ?? [];
  extrasMap[category] = moveEntry(extras, entryId, direction);
  saveCategoryExtras(extrasMap);
  return extrasMap[category];
}

/**
 * Drag/drop: moves a locally-added extra to sit right before `targetId`
 * within its category. No-op when either id is a built-in entry.
 */
export function reorderCategoryEntryTo(category: string, entryId: string, targetId: string): TextEntry[] {
  const extrasMap = loadCategoryExtras();
  const extras = extrasMap[category] ?? [];
  extrasMap[category] = moveEntryTo(extras, entryId, targetId);
  saveCategoryExtras(extrasMap);
  return extrasMap[category];
}

/**
 * Removes a text from a static category: if it's a locally-added extra it's
 * dropped from the extras list, otherwise it's a built-in entry and gets
 * recorded in the deleted set so it's filtered out on load.
 */
export function deleteCategoryEntry(category: string, entryId: string): void {
  const extrasMap = loadCategoryExtras();
  const extras = extrasMap[category] ?? [];
  if (extras.some((e) => e.id === entryId)) {
    extrasMap[category] = extras.filter((e) => e.id !== entryId);
    saveCategoryExtras(extrasMap);
    return;
  }
  const deletedMap = loadCategoryDeleted();
  const deleted = deletedMap[category] ?? [];
  if (!deleted.includes(entryId)) {
    deletedMap[category] = [...deleted, entryId];
    saveCategoryDeleted(deletedMap);
  }
}

/**
 * Edits a text in a static category. Locally-added extras are edited in
 * place; built-in entries get a local text override recorded so their
 * edited text persists without touching texts.json.
 */
export function editCategoryEntry(category: string, entryId: string, text: string): void {
  const trimmed = text.trim().slice(0, MAX_CHARS);
  const extrasMap = loadCategoryExtras();
  const extras = extrasMap[category] ?? [];
  if (extras.some((e) => e.id === entryId)) {
    extrasMap[category] = extras.map((e) =>
      e.id === entryId
        ? { ...e, text: trimmed, boss: trimmed.split("\n")[0].slice(0, 40) || e.boss, characterCount: trimmed.length }
        : e,
    );
    saveCategoryExtras(extrasMap);
    return;
  }
  const editsMap = loadCategoryEdits();
  editsMap[category] = { ...(editsMap[category] ?? {}), [entryId]: trimmed };
  saveCategoryEdits(editsMap);
}

// ---------- Multi-box paste (splits by **Título** headers, chunks of 5) ----------

const SECTION_HEADER_RE = /^\*\*(.+)\*\*$/;
const ITEMS_PER_BOX = 5;

/** Splits raw input into {title, items[]} sections based on standalone **Título** lines. */
export function parseMultiBoxSections(rawInput: string): { title: string; items: string[] }[] {
  const lines = rawInput.normalize("NFC").split("\n").map((l) => l.trim());
  const sections: { title: string; items: string[] }[] = [];
  let current: { title: string; items: string[] } | null = null;

  for (const line of lines) {
    if (!line || line === "---") continue;
    const headerMatch = line.match(SECTION_HEADER_RE);
    if (headerMatch) {
      current = { title: headerMatch[1].trim(), items: [] };
      sections.push(current);
      continue;
    }
    if (current) current.items.push(stripListFormatting(line));
  }

  return sections.filter((s) => s.items.length > 0);
}

/**
 * Creates one box per `ITEMS_PER_BOX`-sized chunk of each detected section.
 * Returns null when the input has no **Título** headers, so callers can fall
 * back to the regular single-box flow.
 */
export function createBoxesFromPaste(raw: string): TextBox[] | null {
  const sections = parseMultiBoxSections(raw);
  if (sections.length === 0) return null;

  const boxes = loadBoxes();
  const newBoxes: TextBox[] = [];

  sections.forEach((section) => {
    const chunks: string[][] = [];
    for (let i = 0; i < section.items.length; i += ITEMS_PER_BOX) {
      chunks.push(section.items.slice(i, i + ITEMS_PER_BOX));
    }
    chunks.forEach((chunk, chunkIndex) => {
      const title = chunks.length > 1 ? `${section.title} (${chunkIndex + 1})` : section.title;
      const id = `box-${Date.now()}-${newBoxes.length}`;
      newBoxes.push({ id, title, entries: makeEntries(chunk, id, `${id}-text`, 1000) });
    });
  });

  const updated = [...boxes, ...newBoxes];
  saveJson(BOXES_KEY, updated);
  return updated;
}
