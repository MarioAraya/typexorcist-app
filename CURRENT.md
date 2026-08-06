# CURRENT — TypeXorcist (ex Textorcist Typing)

Última sesión: 2026-08-02

## En progreso

### Mejoras post-commit `0603014` (sin commitear)

**Completado esta sesión:**
- [x] **Fix vocales con tilde (á é í ó ú ñ) cross-browser** — `TypingArea.tsx`: reemplazado el detector basado en `InputEvent.inputType === "insertCompositionText"` (no confiable en Safari) por el CompositionEvent API estándar (`compositionstart`/`compositionend`). Mientras `composing === true` se ignora el evento `input`; el carácter final se toma de `e.data` en `compositionend`, normalizado con `.normalize("NFC")`. Verificado funcionando en textos **old y new**.
- [x] `custom-texts.ts`: `normalizeEntries()` — normaliza a NFC entradas ya persistidas en localStorage que quedaron guardadas en unicode descompuesto (pegados desde Notion, etc.) — así el fix también corrige texto viejo ya guardado, no solo lo nuevo. `parseCustomTexts`/`parseMultiBoxSections` también normalizan el input crudo a NFC antes de procesar.
- [x] `custom-texts.ts`: overrides por categoría estática (`getCategoryEntries`, `addTextsToCategory`, `deleteCategoryEntry`) — permite agregar/borrar textos sobre categorías fijas de `texts.json` sin tocar el archivo, vía localStorage (`textorcist:category-extras` / `textorcist:category-deleted`)
- [x] `custom-texts.ts`: `parseMultiBoxSections` + `createBoxesFromPaste` — pega texto con headers `**Título**` y separadores `---`, se auto-divide en cajas de 5 items por sección
- [x] `progress.ts`: cada métrica (wpm/accuracy/errors/timeSeconds) guarda su propio mejor valor independiente
- [x] `loadLastEntryId`/`saveLastEntryId` en `progress.ts` — recuerda último texto completado
- [x] `TextSelect.tsx`: sección destacada dinámica (`findSectionKeyFor`) — resalta la caja/categoría del último texto completado
- [x] `Results.tsx`: badges de delta (+/-) por métrica comparando contra `previousBest`
- [x] `TypingArea.tsx` + `app.tsx`: aviso "🔁 último texto del grupo" (`isLastInGroup`)
- [x] `TypingArea.tsx`: referencia "Mejor: X wpm · Y% · Z err · Ws" visible mientras se escribe (prop `best`)
- [x] `Keyboard` recibe `errorCounts` en vivo (antes solo al final)
- [x] typecheck limpio + tests pasando (verificado esta sesión)

**Decisiones tomadas:**
- Mejor personal ahora es por-métrica, no un único registro ganado por wpm
- Fix de tildes usa CompositionEvent API en vez de heurísticas sobre `inputType` — ver memoria guardada `feedback_deadkey_composition` para no repetir el bug (Safari no reporta `insertCompositionText` de forma confiable)

**Preguntas pendientes antes de continuar:**
1. ¿Commitear ya estos cambios o seguir iterando? (working tree tiene varios archivos modificados sin commit)

## Completado sesiones anteriores (resumen, ver `git log` para detalle)

- Cajas de texto reordenables, sonido de máquina de escribir, botones reiniciar/siguiente (`0603014`)
- "Mis Afirmaciones", ENTER avanza en resultados, fix foco tras dropdowns (`b626c1a`)
- Pantalla Configuración, textos propios, dropdowns de navegación (`d52ea99`)

## Pendiente (próximos pasos inmediatos)

- [ ] Commitear cambios actuales (fix de tildes + overrides de categoría + multi-box paste + mejoras de progreso/resultados)
- [ ] Resolver deploy Contabo — requiere que el usuario provisione el VPS primero (bloqueador maestro, ver `../NOTION.md`)
- [ ] Decidir si "Mis Textos"/"Mis Afirmaciones" necesitan función de borrar entradas (hoy solo agregar) — nota: categorías estáticas ya tienen `deleteCategoryEntry`
- [ ] Cap opcional al número total de entries en `custom-texts.ts` (hoy solo cap por caracteres)
- [ ] Temas de color — Light/Yellow/Coffee con `data-theme` (ver IDEAS.md)

## Notas

- Hook bloquea commit/push directo a `main` — usar `ALLOW_MAIN_COMMIT=1 git commit ...`; push no requiere flag especial.
- Verificación visual sin browser MCP: Playwright headless vía `cd /Users/maaya/dev/timer-app && node -e "..."`.
- Caveman mode activo toda la sesión.
- **Bug de tildes (resuelto 2026-08-02):** si en el futuro aparecen problemas con vocales acentuadas o ñ en algún input, revisar primero si se está usando `InputEvent.inputType` para detectar composición — Safari no lo reporta bien. Usar `compositionstart`/`compositionend` en su lugar (ver memoria `feedback_deadkey_composition`).

## Infraestructura

| Servicio | URL |
|----------|-----|
| App staging (homelab) | `https://typing.lab` |
| Gitea repo | `http://gitea.lab/maaya/typing-app` |
| GitHub repo | `https://github.com/MarioAraya/typexorcist-app` |
| Drone CI | `https://drone.lab` |
| App pública (objetivo) | `https://typexorcist.marioaraya.com` — pendiente VPS Contabo |

- Dev server: `npm run dev` → http://localhost:5173/
