# CURRENT — TypeXorcist (ex Textorcist Typing)

Última sesión: 2026-07-19

## Completado sesiones recientes

- [x] Pantalla Configuración (`Settings.tsx`) — toggle sonido de error, **off por defecto**, volumen atenuado (gain 0.18→0.06)
- [x] "Mis Textos" — modal para agregar textos propios (doble Enter = texto nuevo, cap 1000 chars/texto, `localStorage`)
- [x] Dropdowns de categoría y texto en el header del typing view (saltar sin volver a selección)
- [x] Results: `SPACE` pausa/reanuda auto-avance, `ENTER` va a siguiente lección de inmediato, botón "Siguiente — {boss}" explícito
- [x] Reemplazados 5 dichos alemanes por 5 dichos globales nuevos
- [x] Layout: teclado top-anchored (ya no centrado verticalmente, quedaba muy abajo con textos cortos), header compacto
- [x] `index.html`: título "Textorcist Typing", meta description, OG tags, favicon emoji ⌨️
- [x] Renombrado de marca: **TypeXorcist** (antes "Textorcist Typing")
- [x] Repo GitHub creado y conectado: `origin` → `https://github.com/MarioAraya/typexorcist-app.git`, pusheado (`main` sincronizado con `gitea` y `origin`)
- [x] `README.md` agregado y pusheado a ambos remotes
- [x] Entry agregado en `marioaraya.com/src/data/projects.ts` (card "Typing.Textorcist", demoUrl `https://typing.marioaraya.com` — pendiente de dominio real)

## Revisión seguridad/refactor/deploy (2026-07-18)

**Seguridad** — limpio, nada urgente:
- Sin `dangerouslySetInnerHTML`/`innerHTML`/`eval` — Preact escapa todo, cero XSS pese a que "Mis Textos" acepta input libre
- `npm audit` → 0 vulnerabilidades. Sin `any`, sin TODO/FIXME
- Todo client-side, sin backend que atacar
- Menor: `custom-texts.ts` no limita cantidad total de entries (solo 1000 chars/texto c/u)
- Menor: `nginx.conf` sin headers CSP (no crítico, app estática sin scripts de terceros)
- IPs LAN/`.lab` en `.drone.yml`/`CURRENT.md`/`DEPLOY.md` ya públicas en GitHub — decisión tomada: dejarlo (mismo patrón que `timer-app`/`vgradio`)

**Refactor** — 1 ítem real:
- `CATEGORY_LABELS` duplicado en `TextSelect.tsx` y `TypingArea.tsx`, ya divergiendo. Debería vivir en `src/lib/categories.ts` único.

**Deploy Contabo** — pendiente, según `2_docs/DEPLOY-CONTABO.md`:
1. `.drone.yml` sigue apuntando al homelab (`host: 192.168.0.104`, `Host(typing.lab)`, sin TLS) — falta patrón Contabo (IP pública, `typexorcist.marioaraya.com`, `websecure`+`tls`+`letsencrypt`, secret `ssh_key_contabo`)
2. **Bloqueante de infra**: registry `192.168.0.103:5000` es LAN-only — Contabo no puede hacer `docker pull` ahí sin VPN/túnel. Alternativa: GHCR/Docker Hub (pendiente decidir)
3. Nombres de container/labels dicen `typing`/`typing-app` — renombrar a `typexorcist`
4. No listado en tabla "Infra objetivo" / "orden de deploy" de `DEPLOY-CONTABO.md`
5. VPS Contabo aún no provisionado — bloqueador maestro compartido con el resto del portfolio (ver `../NOTION.md`)

## En progreso (esta sesión)

- [ ] Nueva sección **"Mis Afirmaciones"** — mismo mecanismo que "Mis Textos" (modal, doble Enter = afirmación nueva, pegar desde Notion) pero:
  - Sección propia, destacada arriba junto a "Game: The Textorcist"
  - Viene pre-cargada por defecto con 9 afirmaciones de ejemplo (las "Afirmaciones 2026-Q3" del usuario)
  - Refactor de paso: `CATEGORY_LABELS` extraído a `src/lib/categories.ts` compartido (aprovechando que se toca en ambos archivos para agregar la nueva categoría)

## Pendiente (próximos pasos)

- [ ] Extraer `CATEGORY_LABELS` a lib compartida (ver arriba)
- [ ] Resolver deploy Contabo (ver checklist arriba) — requiere que el usuario provisione el VPS primero
- [ ] Más dichos alemanes/globales si se retoma esa idea (nota vieja, quedó resuelta parcialmente al reemplazar alemanes por globales)
- [ ] Temas de color — Light/Yellow/Coffee con `data-theme` (ver IDEAS.md)

## Notas

- Hook bloquea commit/push directo a `main` — usar `ALLOW_MAIN_COMMIT=1 git commit ...` y pushear normal (ya no requiere flag especial para push, confirmado en sesiones recientes).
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
- 38 tests pasando, typecheck limpio
