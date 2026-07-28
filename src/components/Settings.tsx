import { useState } from "preact/hooks";
import { loadSettings, saveSettings } from "../lib/settings";

interface SettingsProps {
  onBack: () => void;
}

export function Settings({ onBack }: SettingsProps) {
  const [settings, setSettings] = useState(() => loadSettings());

  function toggleErrorSound() {
    const next = { ...settings, errorSoundEnabled: !settings.errorSoundEnabled };
    setSettings(next);
    saveSettings(next);
  }

  function toggleKeySound() {
    const next = { ...settings, keySoundEnabled: !settings.keySoundEnabled };
    setSettings(next);
    saveSettings(next);
  }

  return (
    <div class="settings-view">
      <header class="typing-header">
        <button class="btn btn-ghost back-btn" type="button" onClick={onBack}>
          ← back
        </button>
        <p class="typing-title">Configuración</p>
        <span />
      </header>

      <div class="settings-list">
        <div class="settings-row">
          <div class="settings-row-text">
            <span class="settings-row-label">Sonido de error</span>
            <span class="settings-row-hint">Reproduce un zumbido al presionar una tecla incorrecta.</span>
          </div>
          <button
            class={`switch${settings.errorSoundEnabled ? " switch--on" : ""}`}
            type="button"
            role="switch"
            aria-checked={settings.errorSoundEnabled}
            onClick={toggleErrorSound}
          >
            <span class="switch-knob" />
          </button>
        </div>

        <div class="settings-row">
          <div class="settings-row-text">
            <span class="settings-row-label">Sonido de máquina de escribir</span>
            <span class="settings-row-hint">Reproduce un clic mecánico al presionar cada tecla correcta.</span>
          </div>
          <button
            class={`switch${settings.keySoundEnabled ? " switch--on" : ""}`}
            type="button"
            role="switch"
            aria-checked={settings.keySoundEnabled}
            onClick={toggleKeySound}
          >
            <span class="switch-knob" />
          </button>
        </div>
      </div>
    </div>
  );
}
