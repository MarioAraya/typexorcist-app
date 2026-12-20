import { useEffect } from "preact/hooks";

const ONBOARDED_KEY = "textorcist:onboarded";

/** First visit = never dismissed the welcome and has no practice history yet. */
export function shouldShowWelcome(hasProgress: boolean): boolean {
  try {
    return !hasProgress && localStorage.getItem(ONBOARDED_KEY) === null;
  } catch {
    return false;
  }
}

export function markOnboarded(): void {
  try {
    localStorage.setItem(ONBOARDED_KEY, "1");
  } catch {
    // ignore
  }
}

interface WelcomeProps {
  onStart: () => void;
  onDismiss: () => void;
}

export function Welcome({ onStart, onDismiss }: WelcomeProps) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Enter") {
        e.preventDefault();
        onStart();
      } else if (e.key === "Escape") {
        onDismiss();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onStart, onDismiss]);

  return (
    <div class="modal-overlay" onClick={onDismiss}>
      <div class="modal welcome" role="dialog" aria-labelledby="welcome-title" onClick={(e) => e.stopPropagation()}>
        <h3 id="welcome-title" class="welcome-title">
          Te damos la bienvenida a <span class="welcome-brand">Teclea</span>
        </h3>
        <p class="welcome-lead">Aprende a escribir sin mirar el teclado, a tu ritmo y con tus propios textos.</p>
        <ol class="welcome-steps">
          <li>
            <span class="welcome-step-icon" aria-hidden="true">⌨</span>
            <span>
              <strong>Apoya los índices en F y J.</strong> Tienen un relieve para encontrarlas sin mirar.
            </span>
          </li>
          <li>
            <span class="welcome-step-icon" aria-hidden="true">🎨</span>
            <span>
              <strong>Cada color es un dedo.</strong> El teclado en pantalla te muestra cuál usar para cada tecla.
            </span>
          </li>
          <li>
            <span class="welcome-step-icon" aria-hidden="true">🎯</span>
            <span>
              <strong>Primero la precisión.</strong> Si te equivocas, el cursor espera la tecla correcta. La
              velocidad llega sola.
            </span>
          </li>
        </ol>
        <div class="modal-actions">
          <button class="btn" type="button" onClick={onDismiss}>
            Explorar primero
          </button>
          <button class="btn btn-primary" type="button" onClick={onStart}>
            Empezar con «Primeros pasos» ↵
          </button>
        </div>
      </div>
    </div>
  );
}
