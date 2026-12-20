import type { KeySoundSetting } from "./sounds";

const STORAGE_KEY = "textorcist:settings";

export type BoxSortOrder = "manual" | "date-asc" | "date-desc";
export type ThemeId = "dark" | "mint" | "light";

export const THEMES: { id: ThemeId; label: string; bg: string; accent: string; fg: string }[] = [
  { id: "dark", label: "Oscuro", bg: "#1b1b1f", accent: "#ffd24a", fg: "#e6e6ea" },
  { id: "mint", label: "Verde claro", bg: "#e6f4ea", accent: "#1f9d55", fg: "#173323" },
  { id: "light", label: "Blanco", bg: "#f4f4f7", accent: "#c27c0e", fg: "#1d1d22" },
];

export interface Settings {
  theme: ThemeId;
  errorSoundEnabled: boolean;
  keySound: KeySoundSetting;
  /** 0–100 */
  soundVolume: number;
  /** Dim header/keyboard while actively typing. */
  focusMode: boolean;
  /** Show the error heatmap overlay on the keyboard during a typing session. */
  heatmapWhileTyping: boolean;
  boxSortOrder: BoxSortOrder;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: "dark",
  errorSoundEnabled: false,
  keySound: "off",
  soundVolume: 60,
  focusMode: false,
  heatmapWhileTyping: true,
  boxSortOrder: "manual",
};

type StoredSettings = Partial<Settings> & { keySoundEnabled?: boolean };

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const stored = JSON.parse(raw) as StoredSettings;
    const { keySoundEnabled, ...rest } = stored;
    const merged: Settings = { ...DEFAULT_SETTINGS, ...rest };
    // Legacy boolean toggle (pre sound packs) → typewriter pack.
    if (stored.keySound === undefined && keySoundEnabled) merged.keySound = "typewriter";
    return merged;
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // storage full — ignore
  }
  listeners.forEach((fn) => fn(settings));
}

type Listener = (settings: Settings) => void;
const listeners = new Set<Listener>();

/** Subscribe to settings saved from anywhere (e.g. the modal opened mid-session). */
export function onSettingsChange(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Sets `data-theme` on <html> and syncs the browser/PWA chrome color. */
export function applyTheme(theme: ThemeId): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  const bg = THEMES.find((t) => t.id === theme)?.bg;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta && bg) meta.content = bg;
}
