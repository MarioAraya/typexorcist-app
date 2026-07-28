const STORAGE_KEY = "textorcist:settings";

export interface Settings {
  errorSoundEnabled: boolean;
  keySoundEnabled: boolean;
}

const DEFAULT_SETTINGS: Settings = {
  errorSoundEnabled: false,
  keySoundEnabled: false,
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
