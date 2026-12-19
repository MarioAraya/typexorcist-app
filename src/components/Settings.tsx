import { useState } from "preact/hooks";
import { loadSettings, saveSettings } from "../lib/settings";
import { useAuth, authAvailable, signIn, signUp, signOut, pushThisDevice } from "../lib/auth";


function AccountSection() {
  const user = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pushed, setPushed] = useState(false);

  if (!authAvailable) return null;

  async function handlePush() {
    if (!confirm("Esto sobrescribe la nube con los datos de ESTE dispositivo. ¿Continuar?")) return;
    setBusy(true);
    await pushThisDevice();
    setBusy(false);
    setPushed(true);
  }

  if (user) {
    return (
      <div class="settings-list">
        <div class="settings-row settings-row--column">
          <div class="settings-row-text">
            <span class="settings-row-label">Cuenta</span>
            <span class="settings-row-hint">
              Conectado como {user.email}. Tu progreso, cajas y afirmaciones se guardan en la nube.
            </span>
          </div>
          <div class="auth-actions">
            <button class="btn btn-ghost" type="button" onClick={handlePush} disabled={busy}>
              {pushed ? "Subido ✓" : "Subir este dispositivo a la nube"}
            </button>
            <button class="btn btn-ghost" type="button" onClick={() => signOut()}>
              Cerrar sesión
            </button>
          </div>
          <span class="settings-row-hint">
            Usalo si este dispositivo tiene datos que no ves en otro (pisa lo que haya en la nube por lo de acá).
          </span>
        </div>
      </div>
    );
  }

  async function submit(e: Event) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "signup") {
        await signUp(email, password);
        setError("Cuenta creada. Si tu proyecto pide confirmación, revisá tu email antes de iniciar sesión.");
      } else {
        await signIn(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error de autenticación");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div class="settings-list">
      <div class="settings-row settings-row--column">
        <div class="settings-row-text">
          <span class="settings-row-label">Cuenta</span>
          <span class="settings-row-hint">
            Iniciá sesión para guardar tu progreso, cajas de texto y afirmaciones en la nube. Sin cuenta,
            la app sigue funcionando normal en este dispositivo.
          </span>
        </div>
        <form class="auth-form" onSubmit={submit}>
          <input
            class="auth-input"
            type="email"
            placeholder="email"
            value={email}
            required
            onInput={(e) => setEmail((e.target as HTMLInputElement).value)}
          />
          <input
            class="auth-input"
            type="password"
            placeholder="contraseña"
            value={password}
            required
            minLength={6}
            onInput={(e) => setPassword((e.target as HTMLInputElement).value)}
          />
          {error && <p class="auth-error">{error}</p>}
          <div class="auth-actions">
            <button class="btn" type="submit" disabled={busy}>
              {mode === "signup" ? "Crear cuenta" : "Iniciar sesión"}
            </button>
            <button
              class="btn btn-ghost"
              type="button"
              onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
            >
              {mode === "signup" ? "Ya tengo cuenta" : "Crear cuenta nueva"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function Settings() {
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
      <AccountSection />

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

interface SettingsModalProps {
  onClose: () => void;
}

/** Overlay wrapper around `Settings` — mounted at the app root so the ⚙ trigger works from any view. */
export function SettingsModal({ onClose }: SettingsModalProps) {
  return (
    <div class="modal-overlay" onClick={onClose}>
      <div class="modal modal--settings" onClick={(e) => e.stopPropagation()}>
        <div class="modal-settings-header">
          <h3>Configuración</h3>
          <button class="btn btn-ghost" type="button" onClick={onClose} aria-label="Cerrar" title="Cerrar">
            ✕
          </button>
        </div>
        <Settings />
      </div>
    </div>
  );
}
