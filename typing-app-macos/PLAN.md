# Plan: Textorcist macOS

Ver SPEC.md pa contexto completo. Orden secuencial, cada fase verificable
antes de seguir.

## Fase 0 — Prerrequisitos (ya listos)
- Rust/cargo instalado ✓
- Xcode CLI tools ✓
- Falta: `rustup target add aarch64-apple-darwin x86_64-apple-darwin`
- Falta: `npm install -g @tauri-apps/cli` (o local en el nuevo package.json)

## Fase 1 — Scaffold Tauri
Crear `typing-app-macos/` con `tauri init` apuntando a `../src` como
frontend. Configurar `vite.config.ts` propio (root `../src`, outDir
`dist` local). Verificar: `npm run tauri dev` abre ventana con la app,
sin errores en consola.

## Fase 2 — Paridad de features (validación manual)
Con la ventana nativa abierta, recorrer manualmente cada feature existente:
- Selección de texto (TextSelect)
- Sesión de tipeo completa (TypingArea) incl. vocales con tilde
- Sonido máquina de escribir
- Resultados + reordenar cajas + ENTER avanza
- Mis Afirmaciones (guardar/usar)
- Teclado virtual LATAM
Cualquier feature que falle en WebView (ej. audio, localStorage, fuentes)
se anota y arregla acá antes de seguir.

## Fase 3 — Build universal
`npm run tauri build -- --target universal-apple-darwin`. Verificar:
- `.app` generado corre en esta Mac
- `file` sobre el binario muestra ambas arquitecturas (lipo -info)
- Icono y nombre de app correctos (no default de Tauri)

## Fase 4 — Tests (después que apruebes fases 1-3 a mano)
Definir con vos qué vale la pena testear (probablemente nada nuevo en Rust,
tal vez smoke test de que el build no rompe). No se escribe nada acá sin
que hayas confirmado que las features andan bien manualmente primero.

## Riesgos
- WebView de macOS (WKWebView) puede diferir de Chrome/Firefox en dead-key
  composition (vocales con tilde) — ver memoria `feedback_deadkey_composition`,
  probar explícitamente en Fase 2.
- `color-mix()` CSS requiere motor moderno — confirmar soporte en WKWebView
  de la versión de macOS que uses.
