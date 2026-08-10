# Features: Textorcist macOS

Checklist de paridad — features heredadas de la app web (`../src`), a validar
manualmente en la app nativa antes de agregar tests. Marcar [x] cuando lo
probaste vos mismo en `tauri dev` o en el build.

- [ ] Selección de texto (TextSelect)
- [ ] Sesión de tipeo (TypingArea) — motor typing-engine.ts
- [ ] Vocales con tilde cross-browser (dead-key composition) en WKWebView
- [ ] Sonido máquina de escribir
- [ ] Resultados: stats finales, retry/next/back
- [ ] Cajas de texto reordenables en resultados
- [ ] ENTER avanza en pantalla de resultados
- [ ] Mejores personales por métrica
- [ ] Sección "Mis Afirmaciones" (guardar/usar texto propio)
- [ ] Foco correcto tras usar dropdowns
- [ ] Teclado virtual LATAM (colores por dedo)
- [ ] Persistencia (localStorage) entre reinicios de la app

## Features nuevas específicas de macOS (fuera de scope inicial)
Ninguna por ahora — este folder es 1:1 con la app web, envuelta en shell
nativo. Si en el futuro querés algo tipo menu bar, atajos globales, etc,
se agrega acá como sección aparte con su propia spec.
