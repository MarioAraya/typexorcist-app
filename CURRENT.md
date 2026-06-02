# CURRENT — Textorcist Typing

Última sesión: 2026-06-02

## En progreso

No hay nada a medias. App v1 completa + features post-v1 todas shippe adas y testeadas.

---

## Completado esta sesión

- [x] **Scaffold** — Vite 5 + Preact 10 + TS strict, vitest, @testing-library/preact
- [x] **Data pipeline** — `scripts/fetch-texts.ts` + `parsePoem` parser; `src/data/texts.json` con 10 versos del wiki
- [x] **Typing engine (puro)** — `createState`, `applyKeystroke`, `computeWpm/Accuracy/Stats` en `src/lib/`; 100% cobertura
- [x] **TypingArea** — captura de teclas global, spans por char, caret parpadeante sin layout shift
- [x] **LiveStats HUD** — WPM / acc / errores / tiempo en vivo
- [x] **TextSelect** — lista de 10 bosses con orden + char count
- [x] **Results** — stats finales + Retry + Pick another
- [x] **Routing** — `app.tsx` maneja select → type → results
- [x] **Tema visual** — dark, mono, keybr-like (dark bg, accent amber, caret parpadeante)
- [x] **Stuck mode** — tecla incorrecta bloquea cursor; buzz Web Audio; shiver + red ring; ghost key overlay
- [x] **Virtual keyboard LATAM** — 5 filas, colores keybr.com por dedo; hint expected key; press animation
- [x] **Enter → `\n`** — versos multi-línea: Enter físico avanza newline en el engine
- [x] **Tests** — 32 tests: engine (18), TypingArea (9), parsePoem (5); todos pasan
- [x] **Docs** — SPEC.md criterios marcados `[x]`, open questions resueltas; features.json; CURRENT.md

---

## Pendiente (próximos pasos sugeridos)

- [ ] **Visual sign-off manual** — recorrer los 10 versos, verificar Enter en saltos de línea, stuck mode en ñ/tildes
- [ ] **`npm run lint`** — no hay config ESLint; `package.json` tiene el script pero falla sin config. Agregar `.eslintrc` o quitar el script
- [ ] **`color-mix()` fallback** — requiere Chrome 111+ / Firefox 113+. Si se quiere soporte broader, reemplazar con colores estáticos
- [ ] **Expected-key hint para shifted chars** — si el verso tiene `!`, el teclado ilumina `1` (correcto físicamente) pero podría confundir
- [ ] **localStorage best WPM** — out of scope v1, pero lo más pedido como siguiente feature
- [ ] **Deploy** — no hay config Vercel/CI aún; `npm run build` produce `dist/` listo para static hosting

---

## Decisiones tomadas (no en el código)

- **Enter requerido entre líneas** — SPEC open question #2 resuelta: usuario eligió Enter obligatorio, no flatten a espacios
- **1 error por posición** — accuracy = `keystrokes / (keystrokes + errorCount)`; múltiples intentos erróneos en misma posición no suman errores
- **Backspace mientras stuck** → desatasca sin retroceder (no retrocede cursor)
- **`stuckKey` en engine puro** — efecto de sonido y CSS son side-effects en componente, engine solo mantiene estado
- **Colores keybr.com** — l-index (slate azul) ≠ r-index (púrpura); meñique izq (olive) ≠ meñique der (verde brillante)
- **`texts.json` commiteado** — wiki API bloqueada en browser vía CORS; fetch solo en build-time

## Notas

- Dev server: `npm run dev` → http://localhost:5173/
- `npm run fetch-texts` necesita red para regenerar versos (rara vez necesario)
- `happy-dom` + `@vitest/coverage-v8` agregados como devDeps (no en spec original, necesarios para tests de componente + cobertura)
- `main` branch directo — no hay PR workflow configurado
