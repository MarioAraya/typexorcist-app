# CURRENT — Textorcist Typing

Última sesión: 2026-06-25

## En progreso

### Cambios de UI sin commitear

Cuatro archivos modificados listos para commit. Cambios verificados con `git diff`:

**`src/components/Keyboard.tsx`**
- Prop `homing?: true` en `KeyDef`
- F y J marcadas como homing keys (`data-homing="true"`)

**`src/styles/app.css`**
- Saturación de teclas por dedo: 18% → 45% (más vívido, estilo keybr)
- Tecla expected: ya no rellena — ahora muestra ring inset + glow sutil
- Tecla pressed: fondo negro `#111` + texto blanco (cualquier tecla)
- Home-row bumps: punto negro `::after` en F y J

**`src/components/TypingArea.tsx`**
- Fix: `setPressedKey(e.key)` se mueve ANTES del guard de focus → la tecla se refleja en el teclado virtual incluso cuando no hay foco activo

**`IDEAS.md`**
- Sección "Temas de color" agregada: Light, Yellow, Coffee con paletas CSS vars y plan de implementación

**Pendiente antes de continuar:**
1. Commitear estos cambios (`Keyboard.tsx`, `TypingArea.tsx`, `app.css`, `IDEAS.md`)
2. Verificar en browser: saturación de colores, ring de expected key, pressed key negro, bumps de F/J

---

## Completado sesiones anteriores

- [x] **7 textos bíblicos nuevos** — `src/data/texts.json` orders 21-27, EN y ES — commit `d79c3af`
- [x] **Dockerfile + nginx.conf** — build multistage Vite → nginx:alpine — commit `32fb662`
- [x] **`.drone.yml`** — pipeline test + deploy-typing-app (solo main) — commit `32fb662`
- [x] **Repo en Gitea** — `http://gitea.lab/maaya/typing-app`
- [x] **Drone CI activado** — build success; app en `https://typing.lab`
- [x] **`DEPLOY.md`** — guía completa con checklist y plantillas — commit `fe7efdc`

## Pendiente (próximos pasos inmediatos)

- [ ] **Commitear cambios UI pendientes** — Keyboard, TypingArea, app.css, IDEAS.md
- [ ] **Verificar en browser** — saturación teclas, expected ring, pressed negro, home bumps F/J
- [ ] **Temas de color** — implementar Light/Yellow/Coffee con `data-theme` en `<html>`, CSS vars, picker en header, `localStorage`
- [ ] **Categorías de texto nuevas** — git, bash, postmortem, jira (ver `IDEAS.md`)
- [ ] **Clon Typing of the Dead** — diseño completo en `IDEAS.md`; MVP estimado 2 días
- [ ] **ESLint** — sin `.eslintrc`; agregar config o quitar script de `package.json`

## Infraestructura homelab

| Servicio | URL |
|----------|-----|
| App en prod | `https://typing.lab` |
| Gitea repo | `http://gitea.lab/maaya/typing-app` |
| Drone CI | `https://drone.lab` |

Deploy automático: push a `main` → Drone build → imagen en `registry.lab` → SSH deploy a `192.168.0.104`.

## Decisiones tomadas

- **`drone_id` como clave SSH para Drone** — misma key que usan otros repos del homelab
- **Traefik via docker labels** — no se toca `external.yml`; el container se auto-registra
- **Textos bíblicos en minúsculas sin puntuación** — consistente con textos existentes
- **Home bumps como `::after` CSS** — no JS, no imagen; punto negro centrado abajo
- **Pressed key siempre negro** — feedback visual universal independiente del dedo

## Notas

- Dev server: `npm run dev` → http://localhost:5173/
- Tests: `npm test` (38 pasando)
- `main` branch directo, sin PR workflow
- `git push gitea main` para deploy manual
