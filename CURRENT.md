# CURRENT — Textorcist Typing

Última sesión: 2026-07-10

## En progreso

### Cambios sin commitear (working tree)

- `src/components/Results.tsx` — countdown auto-avance 5s→10s, pausa/reanuda clickeando el círculo del countdown
- `src/styles/app.css` — `cursor: pointer` en `.countdown-ring`

Confirmado por el usuario con screenshot: el heatmap de teclas (feature de sesión anterior, commit `9d17412`) funciona bien en producción — círculos + arcos de confusión visibles y coherentes ("El Oráculo" resultado, A/S/E/O con errores marcados).

**Push a gitea**: al día, `gitea/main` en `b9387de` (mismo que local antes de esta sesión). Los 2 cambios de hoy siguen sin commitear/pushear.

## Completado esta sesión

- [x] **Countdown de auto-avance 5s → 10s** (`AUTO_ADVANCE_SECS` en `Results.tsx`) — usuario pidió más tiempo antes de saltar al siguiente texto
- [x] **Pausa del auto-avance** — click en el círculo del countdown (dentro del botón "avanzar") togglea `paused`; muestra ▶ y congela el anillo cuando está pausado, sin disparar el avance inmediato (usa `stopPropagation` para no activar el `onClick` del botón padre). Clickear el resto del botón (nombre del boss) sigue avanzando de inmediato, sin cambios.
- [x] Confirmado visualmente (screenshot del usuario) que el heatmap de teclas difíciles funciona correctamente en el navegador — pendiente de sesión anterior, ya resuelto
- [x] typecheck + 38 tests pasando

## Pendiente (próximos pasos inmediatos)

- [ ] **Commit + push** de los 2 cambios de hoy (countdown 10s + pausa)
- [ ] **Agregar GitHub remote** (arrastrado, varias sesiones sin resolver)
- [ ] **Más dichos alemanes/globales** — usuario pidió 10 de cada uno; solo hay 5 entries × 2 dichos por entry
- [ ] **Temas de color** — Light/Yellow/Coffee con `data-theme`, CSS vars, picker en header (ver IDEAS.md)

## Notas

- Este repo tiene un hook que bloquea commit/push directo a `main` (`❌ Commit directo a 'main' bloqueado` / `❌ Push directo a 'main' bloqueado`), pese a que `CLAUDE.md` dice "main branch, no PR workflow". El usuario ya confirmó 2 veces que prefiere bypass: `ALLOW_MAIN_COMMIT=1 git commit ...` y `ALLOW_PROTECTED_PUSH=1 git push gitea main`. Usar ese patrón directo la próxima vez sin volver a preguntar, salvo que el usuario diga lo contrario.
- Gitea (`192.168.0.103:3000`) es intermitente — cae y vuelve entre pedidos. Verificar con `curl -s -o /dev/null -w "%{http_code}\n" --max-time 5 http://192.168.0.103:3000` antes de pushear; si falla, reintentar más tarde.
- El heatmap de teclas no puede mostrar vocales acentuadas (á é í ó ú) porque el teclado virtual LATAM no tiene teclas dedicadas para ellas (se escriben con dead-key + vocal) — limitación conocida, no bug.
- Caveman mode activo toda la sesión.

## Arquitectura del fix de acentos (referencia, sin cambios recientes)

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
- `main` branch directo, sin PR workflow (pero con hook de protección — ver Notas)
