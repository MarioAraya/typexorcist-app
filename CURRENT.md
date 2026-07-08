# CURRENT — Textorcist Typing

Última sesión: 2026-07-06

## En progreso

### Cambios sin commitear (working tree)

Toda la sesión quedó en el working tree, nada commiteado todavía. Falta decisión del usuario sobre si commitear ahora o seguir iterando.

**Archivos modificados:**
- `index.html` — title → "Typing app"
- `src/app.tsx` — History API (back button/swipe Safari)
- `src/components/Keyboard.tsx` — overlay heatmap (círculos + arcos)
- `src/components/Results.tsx` — sección heatmap de errores
- `src/components/TextSelect.tsx` — link Steam, nueva categoría `biblico`, grid responsive
- `src/components/TypingArea.tsx` — hook `recordKeyError`, label `biblico`
- `src/data/texts.json` — orders 21-27 recategorizados `verse` → `biblico`
- `src/styles/app.css` — grid auto-fit, filas más chicas + scroll 16 filas, heatmap CSS, link hover
- `src/lib/key-stats.ts` (nuevo) — localStorage: errores por tecla + confusiones

**Push a gitea sigue pendiente** (arrastrado de sesión anterior, no resuelto):
- `gitea/main` está 2 commits atrás: `88a64e9`, `22d30d1` sin pushear
- Sumado a esto, todo lo de hoy tampoco está commiteado

## Completado esta sesión

- [x] **Heatmap de teclas difíciles** — nuevo `src/lib/key-stats.ts` guarda en localStorage errores por tecla y pares de confusión (expected→actual), acumulado entre sesiones. `Keyboard.tsx` mide posición de cada tecla vía DOM y dibuja overlay SVG (círculos rojos por frecuencia de error, flechas curvas azules entre teclas confundidas). Se muestra en `Results.tsx` bajo "Tus letras más difíciles" — solo si hay data histórica.
- [x] **Back nav con History API** — `app.tsx` hace `history.pushState` al salir de "select"; listener `popstate` fuerza volver a home. Cmd/swipe-back de Safari ahora regresa a selección de texto desde typing o results. (Se descartó primero un enfoque de "doble tecla simultánea = back", el usuario pidió explícitamente History API en su lugar.)
- [x] **Link a Steam** en título de sección "Game: The Textorcist" → `store.steampowered.com/app/940680/...`, mismo estilo que el texto normal, solo cambia color+underline en hover.
- [x] **Categoría `biblico` nueva** — se detectó que orders 21-27 (Peter the Vigilant, Apocalipsis: El Dragón, El Pastor de Sion, The Armored Saint, Sombra del Altísimo, The War in Heaven, Principados y Potestades) eran versículos bíblicos, no bosses del juego. Movidos de `verse` a `biblico`, con label "Versículos Bíblicos" en TextSelect y TypingArea.
- [x] **Grid de selección de texto** — de 2 columnas fijas a `repeat(auto-fit, minmax(280px, 1fr))` (más columnas si hay espacio), `.app--select`/`.text-select` con max-width 1400px. Filas de boss-item más compactas (padding 8px→5px, fuentes reducidas). Lista con scroll vertical limitado a 16 filas visibles (`max-height` + `overflow-y:auto`).
- [x] **Title del documento** → "Typing app" (antes "Textorcist Typing")
- [x] **Verificado**: los 10 textos que el usuario pegó de "otra fuente" del juego YA estaban todos en `texts.json`, solo con nombres de boss distintos (Master=Ray's Master, Exorcists Showdown=Cardinal, The Gates of Hell=Lilith). No se agregó nada, solo se confirmó.
- [x] 38 tests pasando, typecheck limpio en cada paso

## Pendiente (próximos pasos inmediatos)

- [ ] **Decidir y hacer commit(s)** de los cambios de hoy (nada está commiteado aún)
- [ ] **Push a gitea** — sigue bloqueado, verificar `curl http://192.168.0.103:3000` y luego `git push gitea main`
- [ ] **Probar heatmap visualmente en navegador** — no se pudo verificar con screenshot tool esta sesión (browsermcp desconectado). Correr `npm run dev`, cometer errores variados tecleando, revisar pantalla de Results.
- [ ] **Agregar GitHub remote** (arrastrado, sin resolver)
- [ ] Resto de pendientes de sesión anterior (temas de color, más dichos alemanes/globales) — ver abajo

## Notas

- El heatmap de teclas NO puede mostrar vocales acentuadas (á é í ó ú) porque el teclado virtual LATAM no tiene teclas dedicadas para ellas (se escriben con dead-key + vocal) — esos errores se registran en localStorage pero no tienen círculo visual en el teclado.
- `browsermcp` (screenshot/click/etc) estuvo desconectado toda la sesión — cualquier verificación visual de UI quedó pendiente de que el usuario la haga manualmente.
- Caveman mode activo toda la sesión (respuestas comprimidas al usuario, código/commits sin comprimir).

---

## Pendientes de sesiones anteriores (sin tocar hoy)

- [ ] **Push a gitea** cuando vuelva el servidor (`git push gitea main`) — ver arriba, sigue igual
- [ ] **Agregar GitHub remote**
- [ ] **Más alemanes/globales** — usuario pidió 10 de cada uno; solo hay 5 entries × 2 dichos por entry
- [ ] **Temas de color** — Light/Yellow/Coffee con `data-theme`, CSS vars, picker en header (ver IDEAS.md)

## Arquitectura del fix de acentos (referencia, sin cambios hoy)

Input pipeline en `TypingArea.tsx`:

```
keydown (window)
  → setPressedKey visual + pause/resume solamente

hidden <input type="text"> (siempre focused cuando game activo)
  → input event: insertCompositionText data="´" → ignorar (dead key placeholder)
  → input event: insertCompositionText data="á" (NFD len>1) → dispatch á
  → input event: insertText data="a" → dispatch a
  → input event: deleteContentBackward → dispatch Backspace
  → keydown Enter → dispatch "\n"
```

## Infraestructura homelab

| Servicio | URL |
|----------|-----|
| App en prod | `https://typing.lab` |
| Gitea repo | `http://gitea.lab/maaya/typing-app` |
| Drone CI | `https://drone.lab` |

Deploy: push a `main` → Drone → imagen en `registry.lab` → SSH a `192.168.0.104`.

- Dev server: `npm run dev` → http://localhost:5173/ (o siguiente puerto libre)
- 38 tests pasando
- `main` branch directo, sin PR workflow
