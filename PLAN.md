# PLAN — Modernización UI / UX (2026-12-19)

Basado en capturas del usuario (Safari, zoom alto). Problemas detectados:

- Header de tipeo desborda a la derecha: stats y ⚙ quedan fuera de pantalla ("TIEM…", "Mejor: 68 wpm · 99% · 1…")
- Título de tipeo con "—" colgando y wrap feo
- `.btn-ghost` usa `--fg-dim` (#4d4d57): botones casi invisibles (ej. "Cerrar sesión" en Configuración)
- Íconos del header home con `font-size: 3.4rem` → tamaños dispares, desalineados
- Heatmap de errores sobre el teclado durante el tipeo distrae
- Sonido de tecla único, plano y sin variación

## Fase 1 — Pantalla de tipeo  ✅ esta sesión

- [x] ⚙ flotante fijo arriba a la derecha, siempre visible durante el tipeo (glass + blur)
- [x] Header reestructurado: fila 1 = volver · título (categoría arriba, frase abajo, ellipsis) · acciones; fila 2 = barra de stats en "pill" + mejor marca. Con `flex-wrap`, nunca desborda
- [x] Caret suave tipo Monkeytype: un solo caret absoluto que se desliza entre caracteres (transición de `transform`), parpadea solo cuando estás quieto
- [x] Caracteres correctos con fade-in suave
- [x] Modo foco (opcional): mientras tipeas, header y teclado se atenúan; vuelven al pasar el mouse o pausar
- [x] Setting "Mapa de errores en el teclado al tipear" (default: activado, igual que antes)

## Fase 2 — Sonidos  ✅ esta sesión

- [x] `src/lib/sounds.ts`: motor Web Audio compartido, sin archivos (funciona offline / PWA)
- [x] Paquetes de sonido seleccionables: Máquina de escribir, Mecánico clicky (blue), Thock (switch táctil grave), Lineal suave, Burbuja, Minimal
- [x] Variación aleatoria de tono/volumen por tecla (suena menos robótico); espacio y Enter con sonido propio (Enter en máquina de escribir = campanita)
- [x] Volumen ajustable
- [x] Sonido de error más amable ("bonk" corto en vez de zumbido sawtooth)
- [x] Preview al elegir un paquete
- [x] Migración: `keySoundEnabled: true` → `keySound: "typewriter"`

## Fase 3 — Configuración  ✅ esta sesión

- [x] Secciones con títulos (Cuenta · Sonido · Tipeo)
- [x] Botones visibles (contraste corregido)
- [x] Selector de sonido como grilla de chips + slider de volumen
- [x] Esc cierra el modal; animación de entrada (fade + scale) y backdrop blur

## Fase 4 — Pulido global  ✅ esta sesión

- [x] Tokens nuevos: `--border`, `--glass`, `--shadow`, `--ease-spring`
- [x] `.btn-ghost` con contraste legible; `:focus-visible` consistente
- [x] Toolbar del home como grupo "pill" glass con íconos del mismo tamaño
- [x] Tooltip con frase completa en cada ítem de lista
- [x] Results: números con count-up animado y entrada escalonada de las tarjetas
- [x] Transiciones entre pantallas con View Transitions API (fallback sin animación)
- [x] Todo respeta `prefers-reduced-motion`

## Fase 5 — Temas y favoritos  ✅

- [x] Temas: Oscuro (default), Verde claro, Blanco — `data-theme` en `<html>`, colores hardcodeados pasados a tokens (`--key-bg`, `--tint-*`, `--track`…); `theme-color` de la PWA sigue al tema
- [x] Favoritos: ★ en Results + tecla F; sección "★ Favoritos" al inicio del home (reordenable, × quita); sincroniza con la nube (`textorcist:favorites`)
- [x] Fix: "100%" desbordaba la tarjeta en Results (font con `clamp`)

## Backlog (no implementado)

- Más temas / color de acento libre
- Favoritos como playlist (que "siguiente" recorra favoritos en vez de la categoría original)
- ★ también en la pantalla de tipeo
- Confetti / celebración al batir récord personal
- Sonidos con samples reales grabados (más realistas, pesan ~200KB)
- Layout mobile / iPad (teclado virtual oculto, texto más grande)
- Copy: subtítulo usa voseo rioplatense ("Elegí… agregá… empezá") — ¿pasar a neutro/chileno?
- Botón "Siguiente — …" en Results con frase completa
