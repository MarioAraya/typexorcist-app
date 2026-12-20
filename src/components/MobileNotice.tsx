import { useState } from "preact/hooks";

const DISMISS_KEY = "textorcist:mobile-notice-dismissed";

/** Touch-only device with no fine pointer (phone, tablet without trackpad/keyboard). */
function isTouchOnly(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(any-pointer: fine)").matches;
}

export function MobileNotice() {
  const [visible, setVisible] = useState(() => {
    try {
      return isTouchOnly() && sessionStorage.getItem(DISMISS_KEY) === null;
    } catch {
      return false;
    }
  });
  if (!visible) return null;

  function dismiss() {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
    setVisible(false);
  }

  return (
    <div class="mobile-notice" role="status">
      <span class="mobile-notice-icon" aria-hidden="true">⌨</span>
      <p>
        <strong>Teclea funciona mejor con un teclado físico.</strong> En celular puedes explorar los textos, pero para
        practicar conecta un teclado o ábrela en el computador.
      </p>
      <button class="icon-btn" type="button" onClick={dismiss} aria-label="Cerrar aviso">
        ✕
      </button>
    </div>
  );
}
