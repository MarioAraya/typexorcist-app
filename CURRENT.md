# CURRENT — TypeXorcist (ex Textorcist Typing)

Última sesión: 2026-08-09

## En progreso

### App macOS universal (Tauri) — `typing-app-macos/`

Nuevo folder dentro del mismo repo, spec-driven (`SPEC.md`/`PLAN.md`/`FEATURES.md`
en `typing-app-macos/`). Envuelve `../src` (Preact/TS existente, sin fork)
en shell nativo Tauri. Fase 0 (prerrequisitos) y Fase 1 (scaffold) completas.

**Contexto recopilado:**
- Elegido Tauri (no Electron/Swift) — reusa `src/` tal cual, bundle chico, universal binary nativo
- Sin firma/notarización por ahora — solo uso local
- Rust targets `aarch64-apple-darwin` + `x86_64-apple-darwin` instalados

**Decisiones tomadas:**
- `typing-app-macos/` tiene su propio `vite.config.ts` (root local, outDir `dist` propio) — desacoplado del build web, pero **npm workspace** compartiendo un solo `node_modules` en la raíz (`package.json` raíz: `"workspaces": ["typing-app-macos"]`)
- Entry point: `typing-app-macos/main.tsx` hace `import "../src/main.tsx"` — necesario porque `index.html` con `script src="../src/main.tsx"` directo NO resuelve (el navegador colapsa `../` contra la URL del server, no contra el filesystem)
- `tauri.conf.json`: `identifier: com.textorcist.app`, `bundle.targets: ["app", "dmg"]` (no "all")

**Bug grande resuelto esta sesión — pantalla negra en Tauri:**
Síntoma: ventana `.app` cargaba completamente negra, sin errores visibles en consola normal, hasta que se abrió el inspector nativo (click derecho → Inspect Element en la ventana de la app) y apareció: `TypeError: undefined is not an object (evaluating 'r2.__H')` en `debug.js:115`.
Causa raíz: **dos copias de `preact` instaladas** — una en `typing-app-macos/node_modules` (por tener su propio `package.json`/`npm install`), otra en `../node_modules` (la que usa `../src` realmente). `preact/debug` (auto-inyectado en dev por `@preact/preset-vite`) inspeccionaba el estado interno de hooks (`__H`) de una instancia de preact distinta a la que renderizaba los componentes → crash silencioso, pantalla negra sin error de red ni de sintaxis.
Fix: convertir `typing-app-macos` en **npm workspace** del `package.json` raíz — un solo `node_modules`, una sola copia de `preact`. Se sacó `preact` de las `dependencies` propias de `typing-app-macos/package.json` (ya no hace falta, se resuelve desde la raíz).

**Preguntas pendientes antes de continuar:**
1. ¿La ventana `.app` ya carga bien tras el fix del workspace? (relanzada, sin errores de resolución en el log — falta confirmación visual del usuario, quedó cortado por `/wrap-session`)
2. Windows: usuario preguntó viabilidad — confirmado viable (Tauri usa WebView2/Edge en Windows, mismo `src-tauri`), pero no se empezó nada — evaluar como fase futura, folder separado (`typing-app-windows/`?) si se decide seguir

## Completado esta sesión

- [x] Spec-driven setup: `typing-app-macos/SPEC.md`, `PLAN.md`, `FEATURES.md`
- [x] Rust targets universal binary instalados (`aarch64-apple-darwin` + `x86_64-apple-darwin`)
- [x] Scaffold Tauri (`tauri init`) con `tauri.conf.json` configurado
- [x] `vite.config.ts` + `index.html` + `main.tsx` propios apuntando a `../src`
- [x] Diagnosticado y resuelto bug de pantalla negra (duplicación de preact → npm workspace)
- [x] `npm run tauri dev` compila y corre sin errores de resolución de módulos

## Pendiente (próximos pasos inmediatos)

- [ ] **Confirmar visualmente** que la ventana `.app` renderiza la UI completa (no solo "sin error en log")
- [ ] Fase 2 del PLAN: recorrer `FEATURES.md` a mano (TextSelect, TypingArea, tildes en WKWebView, sonido, Resultados, Mis Afirmaciones, teclado virtual, persistencia)
- [ ] Fase 3: `npm run tauri build -- --target universal-apple-darwin`, verificar con `lipo -info` que el binario es universal
- [ ] Renombrar bundle display name si sigue apareciendo como "app" en vez de "Textorcist" en Dock/Cmd+Tab (revisar `tauri.conf.json` productName vs Info.plist generado)
- [ ] Fase 4 (tests) — explícitamente pausada hasta que el usuario valide todo a mano
- [ ] Evaluar viabilidad Windows (Tauri + WebView2) como fase futura si el usuario quiere

## Notas

- Servidor dev macOS: puerto **5174** (fijo, `strictPort: true`) — separado del web (**5173**) para poder correr ambos a la vez
- Para levantar: `cd typing-app-macos && npm run tauri dev` (mejor en foreground/terminal propio del usuario que backgrounded — GUI apps backgrounded via `nohup` desde el harness a veces mueren solas sin dejar rastro de error)
- Debug de ventanas Tauri en blanco: **siempre** abrir el inspector nativo (click derecho → Inspect Element) antes de asumir que "no hay error" — la consola de Safari apuntando al mismo puerto puede no mostrar nada útil si hay confusión de pestañas/ventanas
- Cache de Vite (`node_modules/.vite`) quedó corrupto una vez tras un primer intento fallido (con error de sintaxis en `main.tsx`) — si algo se ve raro tras cambiar config, probar `rm -rf node_modules/.vite` primero
- Hook bloquea commit/push directo a `main` — usar `ALLOW_MAIN_COMMIT=1 git commit ...`
- Caveman mode activo toda la sesión

## Infraestructura

| Servicio | URL |
|----------|-----|
| App staging (homelab) | `https://typing.lab` |
| Gitea repo | `http://gitea.lab/maaya/typing-app` |
| GitHub repo | `https://github.com/MarioAraya/typexorcist-app` |
| Drone CI | `https://drone.lab` |
| App pública (objetivo) | `https://typexorcist.marioaraya.com` — pendiente VPS Contabo |

- Dev server web: `npm run dev` → http://localhost:5173/
- Dev server macOS (Tauri): `cd typing-app-macos && npm run tauri dev` → ventana nativa + http://localhost:5174/
