# CURRENT — TypeXorcist (ex Textorcist Typing)

Última sesión: 2026-10-21

## Completado esta sesión

- [x] Results: números más grandes, borde+glow verde en delta positivo/muy positivo, quitado sufijo "— exorcised" del título (commit `86b0cfd`)
- [x] Fix memory leak grave: `playKeySound`/`playStuckSound` creaban un `AudioContext` nuevo por cada tecla — tipeando rápido o con tab en background se acumulaban sin liberar (visto: 4.35GB en una pestaña). Ahora reusan un único context compartido (commit `167b435`)
- [x] Fix app macOS (Tauri): `vite.config.ts` no apuntaba `envDir` a la raíz del repo, así que el build nunca inyectaba las vars de Supabase — login quedaba inoperante en la app nativa (commit `7f6e0c5`)
- [x] Fix sync post-login: `TextSelect` no escuchaba `onSyncComplete`, así que tras iniciar sesión las cajas/afirmaciones remotas no aparecían hasta reiniciar la app manualmente (commit `c18ac0a`)
- [x] Editar frases individuales (✎) en afirmaciones, cajas y extras de categoría — built-ins de `texts.json` se editan vía override local sin tocar el archivo fuente
- [x] Editar caja completa (✎ junto al 🗑 del header) — reusa el modal "Nueva caja" prefilled
- [x] Reordenar frases: click para activar (borde accent) + flechas de teclado, o arrastrar el handle ⠿ (Pointer Events + `setPointerCapture`, con fallback a `window` listeners)
- [x] Fix bug de orden: cajas usaban `box.title` como `category` interna — dos cajas con mismo título mezclaban sus frases al avanzar. Ahora usan `box.id` (commits agrupados en `12148ad`)
- [x] Botón "+" nueva caja pasa de columna lateral a card vacía al final del grid
- [x] Verificado drag-and-drop funcionando con mouse real simulado (Playwright, spec descartado después) contra el dev server — reordena y la línea de inserción aparece correctamente
- [x] Todo commiteado en 5 commits separados por tema (ver `git log`); `docs/*.md` sueltos quedan fuera del commit, ver pendiente abajo
- [x] `npm run typecheck` y `npm run test` (38 tests) limpios en cada commit
- [x] Fix drag con trackpad real: el usuario confirmó que con mouse funcionaba pero con trackpad no — el fallback a listeners en `window` solo se activaba si `setPointerCapture` lanzaba excepción, y con trackpad real el capture se puede "llamar sin error" sin redirigir eventos de verdad. Ahora window-listeners van siempre, sin depender de si el capture pareció funcionar (commit `8501774`)

## Pendiente (próximos pasos inmediatos)

- [ ] **Supabase caído**: `https://jhrlcdntmtfdkwavrxni.supabase.co` no responde (DNS/timeout) ni abriendo la URL directo en el navegador — probablemente el proyecto fue pausado por inactividad (plan free) o eliminado. Revisar https://supabase.com/dashboard; si está pausado, reactivar; si no existe más, recrear usando `docs/API.md` como referencia del schema (`user_state`)
- [ ] Decidir si commitear `docs/API.md`, `docs/FLOWS.html`, `docs/LOG.md`, `docs/README.md` (siguen sin trackear, generados sesión 2026-09-12)
- [ ] `docs/` ya tenía `PLAN.md`, `SPEC.md`, `TASKS.md`, `TESTING.md`, `frases.txt`, `references/` de antes (desde 2026-06-02) — revisar si siguen vigentes o quedaron obsoletos frente a los nuevos README/API
- [ ] Confirmar en Safari/Chrome reales con trackpad físico que el fix de drag (commit `8501774`) resolvió el bug — solo verificado con mouse simulado vía Playwright hasta ahora
- [ ] No hay botón visible para mover frases dentro de categorías estáticas cuando son built-in (intencional, pero sin feedback — evaluar si conviene ocultar el handle en vez de dejarlo inerte)
- [ ] Retomar pendientes de la app macOS (Tauri) — ver sección abajo

## Future feature (anotado, sin implementar)

### Generación de frases/afirmaciones vía LLM o BD propia

Idea: en el modal "Nueva caja de textos", agregar modo alterno donde en vez de pegar frases separadas por Enter doble, el usuario escribe un **prompt/tema** y el sistema genera **10 frases cortas** para esa caja, sin comillas al inicio/final.

**Dos fuentes posibles:**
1. **LLM vía API** — modelo barato (Haiku o Deepseek) genera on-demand
2. **BD propia precargada** — banco de frases por temas comunes, sin costo de API

**Decisión del usuario:** probablemente partir con Anthropic (créditos ya disponibles), evaluando antes si conviene precargar una BD grande primero (reduce llamadas, da fallback offline). Posible híbrido.

**Puntos a definir antes de implementar:**
- [ ] Dónde guardar la API key (necesita backend/proxy, no bundle frontend)
- [ ] Modelo: Haiku vs Deepseek — costo/latencia
- [ ] Sanitizar output (sin comillas, límite de caracteres)
- [ ] Estructura/tamaño de BD precargada si se hace ese camino primero
- [ ] UI: toggle "pegar texto" vs "generar por tema"
- [ ] Rate limiting / costo

## En progreso (heredado, sin actividad esta sesión)

### App macOS universal (Tauri) — `typing-app-macos/`

Sin tocar desde 2026-08-21 salvo el fix de `envDir` de hoy. Pendiente real: **confirmar visualmente** que la ventana `.app` renderiza bien.

- [ ] Confirmar visualmente que `.app` carga UI completa
- [ ] Fase 2: recorrer `FEATURES.md` a mano
- [ ] Fase 3: `npm run tauri build -- --target universal-apple-darwin` + `lipo -info`
- [ ] Revisar productName en Dock/Cmd+Tab
- [ ] Windows (Tauri + WebView2) evaluado viable, no iniciado
- [ ] Publicación fuera de esta Mac requiere Apple Developer Program + firma/notarización

## Notas

- Hook bloquea commit/push directo a `main` — usar `ALLOW_MAIN_COMMIT=1 git commit ...`
- Ver notas de infraestructura/homelab en secciones previas de este archivo (historial en git) y en memoria global (`reference_homelab_proxmox.md`)

## Infraestructura

| Servicio | URL |
|----------|-----|
| App staging (homelab) | `https://typing.lab` |
| Gitea repo | `http://gitea.lab/maaya/typing-app` |
| GitHub repo | `https://github.com/MarioAraya/typexorcist-app` |
| Drone CI | `https://drone.lab` |
| App pública (objetivo) | `https://typexorcist.marioaraya.com` — pendiente VPS Contabo |
| Supabase | `https://jhrlcdntmtfdkwavrxni.supabase.co` — **caído, ver pendiente arriba** |

- Dev server web: `npm run dev` → http://localhost:5173/
- Dev server macOS (Tauri): `cd typing-app-macos && npm run tauri dev` → ventana nativa + http://localhost:5174/
