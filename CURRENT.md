# CURRENT — Teclea (ex TypeXorcist / Textorcist Typing)

Última sesión: 2026-12-20

## Completado esta sesión (2026-12-19 → 20)

- [x] UI moderna: ⚙ flotante, header de tipeo en 2 filas, caret deslizante, modo foco, View Transitions, count-up en Results (`fd86d95`)
- [x] Sonidos sintetizados seleccionables (6 paquetes) + volumen + sonido de error nuevo (`src/lib/sounds.ts`)
- [x] Temas Oscuro / Verde claro / Blanco (`data-theme`, tokens en `theme.css`)
- [x] Favoritos: ★ + tecla F en Results, sección "★ Favoritos" en el inicio, sincronizados (`478bceb`)
- [x] `PLAN.md` (modernización UI) y `LAUNCH.md` (checklist de lanzamiento y monetización) (`ea9acaa`)
- [x] **Sin commitear aún**: sacado todo el contenido de Textorcist (categoría + scraper de la wiki), app renombrada a **Teclea** (título, manifest, íconos "Te"), nueva categoría "Primeros pasos" (8 ejercicios progresivos), afirmaciones iniciales genéricas (solo para usuarios nuevos), copy en tú neutro, sync con merge (`src/lib/sync-merge.ts` + tests) en vez de pisar datos, bienvenida en la primera visita, aviso mobile, `public/privacidad.html`, botón "Borrar mi cuenta" + RPC `delete_account` en `supabase/schema.sql`
- [x] typecheck + 60 tests + build limpios; flujo de primera visita, privacidad y aviso mobile verificados con Playwright

## Pendiente (próximos pasos inmediatos)

- [ ] Commitear y deployar el cambio Teclea / legal / onboarding
- [ ] Al reactivar Supabase: correr `supabase/schema.sql` completo (incluye la función nueva `delete_account`)
- [ ] Agregar un email de contacto en `public/privacidad.html`
- [ ] Revisar disponibilidad del dominio y handles de "Teclea"; el dominio objetivo `typexorcist.marioaraya.com` hay que renombrarlo
- [ ] Repo GitHub `typexorcist-app` y el proyecto Vercel siguen con el nombre viejo (renombrar es opcional)
- [ ] Si tenías frases propias agregadas a la categoría "The Textorcist", ya no se muestran (la categoría no existe)
- [ ] Siguiente bloque de `LAUNCH.md`: dominio, `og:image`, analítica (Plausible/Umami), Sentry, teclados España/US-Intl

- [ ] **Push a gitea falló**: `192.168.0.103:3000` inaccesible (homelab apagado o fuera de LAN). Correr `/deploy gitea` cuando esté arriba
- [ ] Instalar PWA desde URL Vercel (Safari → Archivo → Agregar al Dock) y confirmar que abre sin red; probar también en iPhone
- [ ] SW solo activo en build prod — en `npm run dev` no hay offline (normal)
- [ ] Botón "Siguiente — …" en Results aún usa `boss` truncado; decidir si mostrar frase completa (botón crecería)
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

Sin tocar desde 2026-08-21 salvo fix de `envDir` (2026-10-21). Con PWA disponible, evaluar si Tauri sigue valiendo la pena. Pendiente real: **confirmar visualmente** que la ventana `.app` renderiza bien.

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
