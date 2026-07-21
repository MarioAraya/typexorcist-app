import type { TextEntry } from "./types";

const CUSTOM_KEY = "textorcist:custom-texts";
const AFFIRMATIONS_KEY = "textorcist:afirmaciones";

/** Safe upper bound per text — keeps the typing view and localStorage well-behaved. */
export const MAX_CHARS = 1000;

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

function loadBucket(storageKey: string): TextEntry[] {
  try {
    const raw = localStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as TextEntry[]) : [];
  } catch {
    return [];
  }
}

function saveBucket(storageKey: string, entries: TextEntry[]): void {
  try {
    localStorage.setItem(storageKey, JSON.stringify(entries));
  } catch {
    // storage full — keep in-memory result even if persistence fails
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

function addTexts(
  storageKey: string,
  category: string,
  idPrefix: string,
  raw: string,
): TextEntry[] {
  const existing = loadBucket(storageKey);
  const blocks = parseCustomTexts(raw);
  const startOrder =
    existing.length > 0 ? Math.max(...existing.map((e) => e.order)) + 1 : 1000;

  const additions: TextEntry[] = blocks.map((text, i) => ({
    id: `${idPrefix}-${Date.now()}-${i}`,
    boss: text.split("\n")[0].slice(0, 40) || `Texto ${existing.length + i + 1}`,
    order: startOrder + i,
    characterCount: text.length,
    text,
    category,
  }));

  const updated = [...existing, ...additions];
  saveBucket(storageKey, updated);
  return updated;
}

export function loadCustomTexts(): TextEntry[] {
  return loadBucket(CUSTOM_KEY);
}

/** Parses raw input, appends the resulting texts to "Mis Textos", and returns the full list. */
export function addCustomTexts(raw: string): TextEntry[] {
  return addTexts(CUSTOM_KEY, "custom", "custom", raw);
}

/** Loads "Mis Afirmaciones", seeding the default set on first use. */
export function loadAffirmations(): TextEntry[] {
  const existing = loadBucket(AFFIRMATIONS_KEY);
  if (existing.length > 0) return existing;

  const seeded: TextEntry[] = DEFAULT_AFFIRMATIONS.map((text, i) => ({
    id: `afirmacion-default-${i}`,
    boss: text.slice(0, 40),
    order: 1000 + i,
    characterCount: text.length,
    text,
    category: "afirmaciones",
  }));
  saveBucket(AFFIRMATIONS_KEY, seeded);
  return seeded;
}

/** Parses raw input, appends the resulting texts to "Mis Afirmaciones", and returns the full list. */
export function addAffirmations(raw: string): TextEntry[] {
  return addTexts(AFFIRMATIONS_KEY, "afirmaciones", "afirmacion", raw);
}
