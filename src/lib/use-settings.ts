import { useEffect, useState } from "preact/hooks";
import { loadSettings, onSettingsChange } from "./settings";
import type { Settings } from "./settings";

/** Live settings: re-renders when the settings modal saves a change. */
export function useSettings(): Settings {
  const [settings, setSettings] = useState(() => loadSettings());
  useEffect(() => onSettingsChange(setSettings), []);
  return settings;
}
