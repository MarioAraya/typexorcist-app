# CURRENT — Textorcist Typing

Última sesión: 2026-06-22

## En progreso

### Verificar paneles flotantes en browser

`DraggablePanel` implementado y con typecheck limpio. Sin verificación visual en browser — pendiente confirmar que drag/escala/pausa funcionan.

**Contexto:**
- Drag funciona desde cualquier parte del panel con threshold 5px
- Cruz `✛` aparece en hover bottom-right
- Rueda escala 0.4×–2.5×, doble clic resetea
- Posición y escala persisten en `localStorage` (`panel:typing-text`, `panel:keyboard`)
- Pausa: overlay blur cuando el usuario hace clic fuera del área o alt-tab; retoma con Enter o clic

**Pendiente de verificar en browser:**
1. ¿Se ve la cruz `✛` al hacer hover sobre texto y teclado?
2. ¿El arrastre mueve el panel?
3. ¿La rueda de 2 dedos escala?
4. ¿Al doble clic vuelve a posición original?
5. ¿El overlay de pausa aparece después de tipear y hacer clic afuera?

---

## Completado (sesiones previas, sin commitear)

- [x] **`DraggablePanel` componente** — `src/components/DraggablePanel.tsx`; drag desde panel completo, threshold 5px, wheel passive:false, localStorage, refs estables
- [x] **Cruz `✛` en hover** — `position: absolute; bottom: 8px; right: 8px`; `cursor: grab/grabbing`; desaparece mientras arrastra
- [x] **Pausa por pérdida de foco** — click fuera de `.typing-area` o `window.blur` → overlay blur; timer se congela; retoma con Enter o clic
- [x] **Layout home 2 columnas** — `.sections-grid { grid-template-columns: 1fr 1fr }` — categorías lado a lado en pantalla
- [x] **Ítems de lista más compactos** — padding reducido, fuentes reducidas
- [x] **`progress.ts`** — nuevo archivo untracked en `src/lib/`
- [x] **`IDEAS.md` creado** — backlog completo: categorías IT/tech, diseño del clon Typing of the Dead, otras features

## Pendiente (próximos pasos inmediatos)

- [ ] **Verificar paneles en browser** — arrancar `npm run dev`, confirmar drag/escala/pausa funcionan
- [ ] **Commitear sesión** — todo sin commit; `DraggablePanel.tsx`, `progress.ts`, `TypingArea.tsx`, `app.css`, `TextSelect.tsx`, `CURRENT.md`, `IDEAS.md`
- [ ] **Categorías nuevas de textos** — agregar entradas `git`, `bash`, `postmortem` a `texts.json` (ver `IDEAS.md`)
- [ ] **Clon Typing of the Dead** — diseño completo en `IDEAS.md`; MVP estimado 2 días
- [ ] **ESLint** — no hay `.eslintrc`; `npm run lint` fallaría; agregar config o quitar script de `package.json`
- [ ] **Deploy** — `npm run build` produce `dist/`; sin CI/Vercel configurado

---

## Decisiones tomadas

- **Drag desde panel completo, no solo handle** — threshold 5px evita drags accidentales al tipear/clickear
- **Cruz en hover, no siempre visible** — menos ruido visual; keybr.com hace lo mismo
- **`position: fixed` para overlay de pausa** — cubre toda la pantalla aunque los paneles estén desplazados
- **Home en 2 columnas** — las 20+ entradas caben en pantalla sin scroll
- **Paneles con `transformOrigin: '50% 0'`** — escala desde arriba del panel, crece hacia abajo

## Ideas en pipeline (ver IDEAS.md)

- **Categorías IT**: `git`, `bash`, `postmortem`, `jira`, `adr`, `errors`, `devops`, `security`
- **Clon Typing of the Dead**: zombies CSS + game loop `requestAnimationFrame` + oleadas
- **Features app actual**: modo error-cero, leaderboard local, stats por letra, resaltado por dedo

## Notas técnicas

- Dev server: `npm run dev` → http://localhost:5173/
- `wheel` event usa `addEventListener` manual `{ passive: false }` — necesario para `preventDefault()`
- Tests: 38 pasando — `npm run test`
- `main` branch directo, sin PR workflow
- 658 líneas de cambios sin commitear (11 archivos)
