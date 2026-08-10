# Spec: Textorcist macOS (Tauri)

## Objective
Versión de escritorio macOS universal (Apple Silicon + Intel) de Textorcist,
la app de mecanografía existente (`../src`). Mismo producto, mismo motor de
tipeo (`typing-engine.ts`), pero como `.app` nativo en vez de pestaña de
navegador. Usuario: vos, uso personal/local, sin distribución externa por ahora.

Éxito = doble clic en `Textorcist.app`, abre ventana, todas las features web
actuales (selección de texto, tipeo, sonido máquina de escribir, resultados,
Mis Afirmaciones, teclado virtual) funcionan igual que en `npm run dev`.

## Tech Stack
- Shell: Tauri 2.x (Rust)
- Frontend: reusa `../src` (Preact + TS) sin fork — mismo código fuente,
  vite build propio con output distinto (`typing-app-macos/dist`)
- Rust targets: `aarch64-apple-darwin` + `x86_64-apple-darwin` → universal binary

## Commands
```bash
# dentro de typing-app-macos/
npm run tauri dev              # levanta shell nativo + frontend en modo dev
npm run tauri build            # build .app arquitectura actual
npm run tauri build -- --target universal-apple-darwin   # universal binary
```

## Project Structure
```
typing-app-macos/
  SPEC.md
  PLAN.md
  FEATURES.md
  package.json          → deps: @tauri-apps/cli, @tauri-apps/api
  vite.config.ts         → root: "../src", build.outDir: "dist" (relativo a esta carpeta)
  index.html              → apunta a ../src/main.tsx
  tsconfig.json           → extiende/referencia ../tsconfig.json
  src-tauri/
    Cargo.toml
    tauri.conf.json       → build.frontendDist: "../dist", devUrl vite dev
    src/main.rs
    icons/
```
Sin duplicar `src/`: `../src` sigue siendo la única fuente de verdad del
frontend, compartida por la app web y la app macOS.

## Code Style
Sigue las convenciones ya establecidas en `../CLAUDE.md` (motor puro sin
side effects, TS estricto). Rust: `src-tauri/src/main.rs` mínimo, sin lógica
de negocio — solo boilerplate de ventana. No meter lógica de app en Rust.

## Testing Strategy
Fase 1 (ahora): sin tests automatizados. Vos probás manualmente cada feature
en `tauri dev` / build local antes de dar por buena una tarea.
Fase 2 (después que valides todo a mano): agregar tests solo donde haga
falta — probablemente ninguno nuevo en Rust (es boilerplate), tests de
integración opcionales para verificar que el build empaqueta bien.

## Boundaries
- **Always:** reusar `../src` tal cual, no copiar/forkear componentes; correr
  `npm run typecheck` en la raíz si tocás algo compartido.
- **Ask first:** cualquier cambio a `../src` motivado por necesidades del
  wrapper Tauri (ej. detectar `window.__TAURI__`); agregar dependencias Rust
  más allá del boilerplate de Tauri.
- **Never:** firmar/notarizar (fuera de scope), tocar `.drone.yml` / deploy
  web existente, mezclar `dist/` de web y macOS.

## Success Criteria
- [ ] `npm run tauri dev` abre ventana nativa con la app funcionando
- [ ] Todas las features actuales (tipeo, sonido, resultados, Mis
      Afirmaciones, teclado virtual, tildes) funcionan igual que en navegador
- [ ] `npm run tauri build -- --target universal-apple-darwin` genera
      `.app` universal que corre en Apple Silicon e Intel
- [ ] App corre sin firma (clic derecho > Abrir la primera vez)

## Open Questions
Ninguna pendiente — resueltas: sin firma/notarización, build propio
desacoplado del build web.
