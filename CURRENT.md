# CURRENT — TypeXorcist (ex Textorcist Typing)

Última sesión: 2026-08-21

## Completado sesión 2026-08-21

- [x] Pantalla resumen de Card (`GroupSummary.tsx`) — al completar todas las frases de una Card se muestra en vez de `Results`: wpm/accuracy promedio, lista de frases con su wpm/acc, badge "nuevo puntaje máximo" si corresponde
- [x] Trigger en `app.tsx`: detecta la transición "no todas completas → todas completas" (por `category`, no se dispara de nuevo en reintentos si ya estaba completo)
- [x] Puntaje máximo por Card persistido (`textorcist:group-best` en localStorage, `loadGroupBest`/`saveGroupBest` en `progress.ts`) — visible en el header de cada Card en `TextSelect` (🏆 junto al wpm promedio)
- [x] Confirmado funcionando por el usuario ("funciona OK")
- [x] Fix: atajos R / Backspace en pantalla de Resultados (`Results.tsx`) no repetían el ejercicio — nunca estaban implementados (solo SPACE/ENTER). Agregado handler `KeyR`/`Backspace` → `onRestart`, hint actualizado. Confirmado funcionando por el usuario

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
1. ¿La ventana `.app` ya carga bien tras el fix del workspace? Sigue sin confirmación visual — dos sesiones seguidas terminaron sin que el usuario reportara si vio la UI cargada (última vez el fix del workspace se aplicó y el log salió limpio, pero nadie confirmó la pantalla)
2. Windows: usuario preguntó viabilidad — confirmado viable (Tauri usa WebView2/Edge en Windows, mismo `src-tauri`), pero no se empezó nada — evaluar como fase futura, folder separado (`typing-app-windows/`?) si se decide seguir
3. Sesión 2026-08-16 (parte 1) fue solo preguntas/consultoría (sin tocar código) — ver Notas para lo discutido: llevar el `.app` a otra Mac, requisitos de publicación (firma/notarización), y workflow de ramas para trabajar desde `dev-docker` (.104) vía SSH remoto
4. Sesión 2026-08-16 (parte 2, infra pura, sin tocar repo): resuelto el setup de trabajar desde `.104` — Tailscale instalado y conectado en `.104` (tailnet IP `100.110.217.73`), VS Code Remote-SSH probado y andando (`code --folder-uri "vscode-remote://ssh-remote+dev-docker/home/maaya"`), extension Claude Code confirmada funcionando ahí. Pendiente real: **confirmar SO de `.104`** — si es Linux, sigue sin poder compilar/testear la app macOS (Tauri) ahí, solo sirve para trabajar en el resto del repo (web) remoto

## Completado esta sesión (2026-08-16)

- [x] Commit + push a gitea del scaffold macOS completo (`d623b42`) — **ojo: `origin` (GitHub) sigue 1 commit atrás**, no se pidió pushear ahí
- [x] `.gitignore` actualizado: `typing-app-macos/src-tauri/target/` y `.../gen/` (evitó commitear 1.9GB de build de Rust)
- Sin cambios de código nuevos — sesión de consultoría (ver Notas)

## Completado sesión 2026-08-09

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
- [ ] Si se quiere publicar/distribuir el `.app` fuera de esta Mac: Apple Developer Program ($99/año) + firma + notarización (`tauri.conf.json` → `bundle.macOS.signingIdentity` + env vars `APPLE_ID`/`APPLE_PASSWORD`/`APPLE_TEAM_ID`) — sin esto Gatekeeper bloquea al abrir (workaround: click derecho → Abrir, solo la 1ª vez)
- [ ] Si se decide trabajar desde `dev-docker` (.104): clonar `typing-app-macos`'s repo ahí vía SSH + VS Code Remote-SSH — pero el build/test de la app macOS (Tauri) sigue necesitando una Mac real, no se puede compilar desde `.104` si es Linux (confirmar SO de esa máquina)

## Notas

- Servidor dev macOS: puerto **5174** (fijo, `strictPort: true`) — separado del web (**5173**) para poder correr ambos a la vez
- Para levantar: `cd typing-app-macos && npm run tauri dev` (mejor en foreground/terminal propio del usuario que backgrounded — GUI apps backgrounded via `nohup` desde el harness a veces mueren solas sin dejar rastro de error)
- Debug de ventanas Tauri en blanco: **siempre** abrir el inspector nativo (click derecho → Inspect Element) antes de asumir que "no hay error" — la consola de Safari apuntando al mismo puerto puede no mostrar nada útil si hay confusión de pestañas/ventanas
- Cache de Vite (`node_modules/.vite`) quedó corrupto una vez tras un primer intento fallido (con error de sintaxis en `main.tsx`) — si algo se ve raro tras cambiar config, probar `rm -rf node_modules/.vite` primero
- Hook bloquea commit/push directo a `main` — usar `ALLOW_MAIN_COMMIT=1 git commit ...`
- Caveman mode activo toda la sesión
- **Remote gitea real: `192.168.0.103:3000` (cicd), NO `.104` (dev-docker)** — el usuario asumía que gitea vivía en `.104`, corregido en sesión 2026-08-16. Tabla de IPs: `.100` Proxmox, `.102` nginx-proxy, `.103` cicd/gitea, `.104` dev-docker
- Workflow de ramas (discutido, no implementado): con 1 sola persona en varias máquinas, rama por dispositivo es fricción innecesaria — mejor rama por feature/tarea + push obligatorio (consciente, no automático) antes de cerrar sesión en cualquier máquina. Rama por dispositivo solo si dos máquinas tocan la misma feature en paralelo sin coordinar
- Llevar el `.app` a otra Mac: build universal (`--target universal-apple-darwin`) cubre Intel + Apple Silicon; sin firma, Gatekeeper pide click derecho → Abrir la primera vez en cada máquina nueva
- Workflow remoto vía `.104` confirmado operativo: Tailscale + VS Code Remote-SSH + extension Claude Code (paste de imágenes funciona en el panel de la extension, NO en terminal integrada remota — sin protocolo iTerm2/Kitty sobre SSH plano). Detalle completo en memoria global (`reference_homelab_proxmox.md`, fuera del repo)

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
