# CURRENT — TypeXorcist (ex Textorcist Typing)

Última sesión: 2026-07-21

## Completado esta sesión y anteriores recientes

- [x] Pantalla Configuración (`Settings.tsx`) — toggle sonido de error, **off por defecto**, volumen atenuado (gain 0.18→0.06)
- [x] "Mis Textos" — modal para agregar textos propios (doble Enter = texto nuevo, cap 1000 chars/texto, `localStorage`)
- [x] **"Mis Afirmaciones"** — nueva sección destacada (borde/tinte de acento) junto a "Game: The Textorcist", pre-cargada con 9 afirmaciones de ejemplo del usuario. Mismo mecanismo que "Mis Textos" (modal, pegar desde Notion, doble Enter = entrada nueva)
- [x] `custom-texts.ts` generalizado a "buckets" reutilizables (Mis Textos / Mis Afirmaciones)
- [x] `CATEGORY_LABELS` extraído a `src/lib/categories.ts` — arregla la duplicación entre `TextSelect.tsx` y `TypingArea.tsx`
- [x] Dropdowns de categoría y texto en el header del typing view (saltar sin volver a selección)
- [x] **Fix de foco**: los `<select>` de categoría/texto retenían el foco del DOM tras cerrarse (incluso sin cambiar valor), bloqueando el input oculto que captura el tecleo → no se podía seguir escribiendo. Arreglado con `onBlur` que reenfoca el input oculto vía `requestAnimationFrame`
- [x] Results: `SPACE` pausa/reanuda auto-avance, **`ENTER` va a la siguiente lección de inmediato**, botón "Siguiente — {boss}" explícito
- [x] Reemplazados 5 dichos alemanes por 5 dichos globales nuevos
- [x] Layout: teclado top-anchored (ya no centrado verticalmente), header compacto
- [x] `index.html`: título, meta description, OG tags, favicon emoji ⌨️
- [x] Renombrado de marca: **TypeXorcist** (antes "Textorcist Typing")
- [x] Repo GitHub creado y conectado: `origin` → `https://github.com/MarioAraya/typexorcist-app.git`
- [x] `README.md` agregado
- [x] Entry en `marioaraya.com/src/data/projects.ts` (card "Typing.Textorcist")
- [x] **Commit `b626c1a` pusheado a `gitea` y `origin` (GitHub)** — working tree limpio, sin cambios pendientes
- [x] typecheck + 38 tests pasando + build limpio (verificado con Playwright headless)

## Revisión seguridad/refactor/deploy (2026-07-18, sigue vigente)

**Seguridad** — limpio, nada urgente:
- Sin `dangerouslySetInnerHTML`/`innerHTML`/`eval`, `npm audit` → 0 vulnerabilidades
- Menor: `custom-texts.ts` no limita cantidad total de entries (solo 1000 chars/texto c/u)
- Menor: `nginx.conf` sin headers CSP
- IPs LAN/`.lab` en `.drone.yml`/`CURRENT.md`/`DEPLOY.md` públicas en GitHub — decisión tomada: dejarlo (mismo patrón que `timer-app`/`vgradio`)

**Refactor** — resuelto:
- ~~`CATEGORY_LABELS` duplicado~~ → extraído a `src/lib/categories.ts` esta sesión

**Deploy Contabo** — sigue pendiente, según `2_docs/DEPLOY-CONTABO.md`:
1. `.drone.yml` sigue apuntando al homelab (`host: 192.168.0.104`, `Host(typing.lab)`, sin TLS) — falta patrón Contabo (IP pública, `typexorcist.marioaraya.com`, `websecure`+`tls`+`letsencrypt`, secret `ssh_key_contabo`)
2. **Bloqueante de infra**: registry `192.168.0.103:5000` es LAN-only — Contabo no puede hacer `docker pull` ahí sin VPN/túnel. Alternativa: GHCR/Docker Hub (pendiente decidir)
3. Nombres de container/labels dicen `typing`/`typing-app` — renombrar a `typexorcist`
4. No listado en tabla "Infra objetivo" / "orden de deploy" de `DEPLOY-CONTABO.md`
5. VPS Contabo aún no provisionado — bloqueador maestro compartido con el resto del portfolio (ver `../NOTION.md`)

## Pendiente (próximos pasos inmediatos)

- [ ] Resolver deploy Contabo (ver checklist arriba) — requiere que el usuario provisione el VPS primero
- [ ] Decidir si "Mis Textos"/"Mis Afirmaciones" necesitan función de borrar entradas (hoy no existe UI para eliminar, solo agregar)
- [ ] Cap opcional al número total de entries en custom-texts.ts (hoy solo cap por caracteres, no por cantidad)
- [ ] Temas de color — Light/Yellow/Coffee con `data-theme` (ver IDEAS.md)

## Notas

- Hook bloquea commit/push directo a `main` — usar `ALLOW_MAIN_COMMIT=1 git commit ...`; el push ya no requiere flag especial (confirmado).
- Verificación visual en este entorno: sin browser MCP conectado, se usa Playwright headless vía `cd /Users/maaya/dev/timer-app && node -e "..."` (playwright instalado ahí, no en este repo) para levantar `npm run dev` + screenshots.
- Caveman mode activo toda la sesión.

## Infraestructura

| Servicio | URL |
|----------|-----|
| App staging (homelab) | `https://typing.lab` |
| Gitea repo | `http://gitea.lab/maaya/typing-app` |
| GitHub repo | `https://github.com/MarioAraya/typexorcist-app` |
| Drone CI | `https://drone.lab` |
| App pública (objetivo) | `https://typexorcist.marioaraya.com` — pendiente VPS Contabo |

- Dev server: `npm run dev` → http://localhost:5173/
- 38 tests pasando, typecheck limpio, build limpio
