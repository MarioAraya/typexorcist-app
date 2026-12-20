import { useEffect, useState } from "preact/hooks";
import { THEMES, loadSettings, saveSettings } from "../lib/settings";
import type { Settings as SettingsData } from "../lib/settings";
import { SOUND_PACKS, playErrorSound, playKeySound } from "../lib/sounds";
import type { KeySoundSetting } from "../lib/sounds";
import { useAuth, authAvailable, signIn, signUp, signOut, pushThisDevice, deleteAccount } from "../lib/auth";


function AccountSection() {
  const user = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pushed, setPushed] = useState(false);

  if (!authAvailable) return null;

  async function handleDelete() {
    if (
      !confirm(
        "Se borrará tu cuenta y todo lo guardado en la nube (progreso, cajas, afirmaciones, favoritos). Los datos de este dispositivo se mantienen. Esta acción no se puede deshacer. ¿Continuar?",
      )
    )
      return;
    setBusy(true);
    try {
      const result = await deleteAccount();
      alert(
        result === "deleted"
          ? "Tu cuenta y tus datos en la nube fueron borrados."
          : "Tus datos en la nube fueron borrados. El acceso con tu email se eliminará cuando el servidor tenga habilitado el borrado completo.",
      );
    } catch (err) {
      alert(`No se pudo borrar la cuenta: ${err instanceof Error ? err.message : "error desconocido"}`);
    } finally {
      setBusy(false);
    }
  }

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
            <button class="btn btn-sm" type="button" onClick={handlePush} disabled={busy}>
              {pushed ? "Subido ✓" : "Subir este dispositivo a la nube"}
            </button>
            <button class="btn btn-sm btn-danger-soft" type="button" onClick={() => signOut()}>
              Cerrar sesión
            </button>
          </div>
          <span class="settings-row-hint">
            Úsalo si este dispositivo tiene datos que no ves en otro (pisa lo que haya en la nube por lo de aquí).
          </span>
          <button class="btn btn-sm btn-danger-soft account-delete" type="button" onClick={handleDelete} disabled={busy}>
            Borrar mi cuenta y datos en la nube
          </button>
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
        setError("Cuenta creada. Si tu proyecto pide confirmación, revisa tu email antes de iniciar sesión.");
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
            Inicia sesión para guardar tu progreso, cajas de texto y afirmaciones en la nube. Sin cuenta,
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

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      class={`switch${on ? " switch--on" : ""}`}
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
    >
      <span class="switch-knob" />
    </button>
  );
}

export function Settings() {
  const [settings, setSettings] = useState(() => loadSettings());

  function update(patch: Partial<SettingsData>) {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  }

  function pickSound(id: KeySoundSetting) {
    update({ keySound: id });
    if (id !== "off") {
      // Short preview: a few keys + space, like a word being typed.
      [0, 90, 170, 260].forEach((ms, i) =>
        setTimeout(() => playKeySound(id, i === 3 ? "space" : "key", settings.soundVolume), ms),
      );
    }
  }

  const soundOn = settings.keySound !== "off" || settings.errorSoundEnabled;

  return (
    <div class="settings-view">
      <AccountSection />

      <section class="settings-section">
        <h4 class="settings-section-title">Apariencia</h4>
        <div class="theme-grid" role="radiogroup" aria-label="Tema">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={settings.theme === t.id}
              class={`theme-chip${settings.theme === t.id ? " theme-chip--on" : ""}`}
              onClick={() => update({ theme: t.id })}
            >
              <span class="theme-swatch" style={{ background: t.bg, color: t.fg }} aria-hidden="true">
                <span class="theme-swatch-text">Aa</span>
                <span class="theme-swatch-dot" style={{ background: t.accent }} />
              </span>
              <span class="theme-chip-label">{t.label}</span>
            </button>
          ))}
        </div>
      </section>

      <section class="settings-section">
        <h4 class="settings-section-title">Sonido</h4>
        <div class="settings-list">
          <div class="settings-row settings-row--column">
            <div class="settings-row-text">
              <span class="settings-row-label">Sonido de teclas</span>
              <span class="settings-row-hint">Se reproduce en cada tecla correcta. Elige uno para escucharlo.</span>
            </div>
            <div class="sound-grid" role="radiogroup" aria-label="Sonido de teclas">
              <button
                type="button"
                role="radio"
                aria-checked={settings.keySound === "off"}
                class={`sound-chip${settings.keySound === "off" ? " sound-chip--on" : ""}`}
                onClick={() => pickSound("off")}
              >
                <span class="sound-chip-label">Silencio</span>
                <span class="sound-chip-hint">Sin sonido</span>
              </button>
              {SOUND_PACKS.map((pack) => (
                <button
                  key={pack.id}
                  type="button"
                  role="radio"
                  aria-checked={settings.keySound === pack.id}
                  class={`sound-chip${settings.keySound === pack.id ? " sound-chip--on" : ""}`}
                  onClick={() => pickSound(pack.id)}
                >
                  <span class="sound-chip-label">{pack.label}</span>
                  <span class="sound-chip-hint">{pack.hint}</span>
                </button>
              ))}
            </div>
          </div>

          <div class="settings-row">
            <div class="settings-row-text">
              <span class="settings-row-label">Sonido de error</span>
              <span class="settings-row-hint">Un "bonk" corto al presionar una tecla incorrecta.</span>
            </div>
            <Toggle
              label="Sonido de error"
              on={settings.errorSoundEnabled}
              onClick={() => {
                const on = !settings.errorSoundEnabled;
                update({ errorSoundEnabled: on });
                if (on) playErrorSound(settings.soundVolume);
              }}
            />
          </div>

          <div class={`settings-row${soundOn ? "" : " settings-row--disabled"}`}>
            <div class="settings-row-text">
              <span class="settings-row-label">Volumen</span>
              <span class="settings-row-hint">{settings.soundVolume}%</span>
            </div>
            <input
              class="range"
              type="range"
              min={0}
              max={100}
              step={5}
              value={settings.soundVolume}
              disabled={!soundOn}
              style={{ "--fill": `${settings.soundVolume}%` }}
              onInput={(e) => update({ soundVolume: Number((e.target as HTMLInputElement).value) })}
              onChange={() => {
                if (settings.keySound !== "off") playKeySound(settings.keySound, "key", settings.soundVolume);
              }}
              aria-label="Volumen"
            />
          </div>
        </div>
      </section>

      <section class="settings-section">
        <h4 class="settings-section-title">Tipeo</h4>
        <div class="settings-list">
          <div class="settings-row">
            <div class="settings-row-text">
              <span class="settings-row-label">Modo foco</span>
              <span class="settings-row-hint">Atenúa el header y el teclado mientras escribes. Vuelven al pasar el mouse.</span>
            </div>
            <Toggle label="Modo foco" on={settings.focusMode} onClick={() => update({ focusMode: !settings.focusMode })} />
          </div>
          <div class="settings-row">
            <div class="settings-row-text">
              <span class="settings-row-label">Mapa de errores al tipear</span>
              <span class="settings-row-hint">Muestra tus teclas más falladas sobre el teclado durante la sesión.</span>
            </div>
            <Toggle
              label="Mapa de errores al tipear"
              on={settings.heatmapWhileTyping}
              onClick={() => update({ heatmapWhileTyping: !settings.heatmapWhileTyping })}
            />
          </div>
        </div>
      </section>

      <p class="settings-footer">
        <a href="/privacidad.html" target="_blank" rel="noopener">Privacidad y términos</a>
      </p>
    </div>
  );
}

interface SettingsModalProps {
  onClose: () => void;
}

/** Overlay wrapper around `Settings` — mounted at the app root so the ⚙ trigger works from any view. */
export function SettingsModal({ onClose }: SettingsModalProps) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  return (
    <div class="modal-overlay" onClick={onClose}>
      <div class="modal modal--settings" onClick={(e) => e.stopPropagation()}>
        <div class="modal-settings-header">
          <h3>Configuración</h3>
          <button class="icon-btn" type="button" onClick={onClose} aria-label="Cerrar" title="Cerrar (Esc)">
            ✕
          </button>
        </div>
        <Settings />
      </div>
    </div>
  );
}
