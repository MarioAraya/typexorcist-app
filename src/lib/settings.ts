const STORAGE_KEY = "textorcist:settings";

export type BoxSortOrder = "manual" | "date-asc" | "date-desc";

export interface Settings {
  errorSoundEnabled: boolean;
  keySoundEnabled: boolean;
  boxSortOrder: BoxSortOrder;
}

const DEFAULT_SETTINGS: Settings = {
  errorSoundEnabled: false,
  keySoundEnabled: false,
  boxSortOrder: "manual",
};

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) };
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
}
