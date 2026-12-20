# LAUNCH — Lanzamiento y monetización

Creado: 2026-12-20. Actualizado 2026-12-20: hechos los bloqueantes legales, el fix del sync, la primera visita, el copy en tú neutro y el aviso mobile (ver ✅). Estado de la app: funcional, PWA offline, temas, sonidos, favoritos. Falta trabajo legal y de producto antes de abrirla al público.

---

## 1. Bloqueantes legales (antes de hacerla pública)

- [x] **Quitar contenido de The Textorcist**: categoría "Game: The Textorcist" (`texts.json`, script `npm run fetch-texts`) viene de la wiki de un juego comercial (nombres de jefes + textos). Reemplazar por contenido propio o de dominio público
- [x] **Renombrar la app** → **Teclea** ✅ (pendiente: revisar disponibilidad de dominio y handles en redes)
- [x] **Versículos bíblicos**: los textos son King James Version (inglés, dominio público) ✅
- [x] **Política de privacidad + términos** ✅ `public/privacidad.html` (pendiente: agregar un email de contacto)
- [x] **Borrar cuenta** ✅: botón en Configuración + RPC `delete_account` en `supabase/schema.sql` (**hay que correr el SQL** al reactivar Supabase; sin él solo se borran los datos, no el usuario)

## 2. Backend

- [ ] **Supabase caído**: reactivar proyecto o recrear desde `docs/API.md` (tabla `user_state`)
- [ ] Alternativa: lanzar v1 sin cuentas (localStorage + PWA) y sumar login después
- [x] **Sync con riesgo de perder datos** → merge por key (`src/lib/sync-merge.ts`): unión de entradas y mejores puntajes ✅. Limitación: los borrados no se propagan en el merge

## 3. Producto mínimo para retener usuarios nuevos

- [x] **Primera visita**: el home actual muestra contenido personal (afirmaciones propias, "PAOS", "Nov 2026"). Para usuarios nuevos: set de contenido genérico + onboarding corto (elegir teclado → primer texto)
- [x] **Idioma unificado**: hoy se mezcla inglés ("Touch-typing-training", nombres de jefes) con voseo rioplatense ("Elegí… agregá…"). Elegir un tono (neutro o chileno) y revisar todo el copy
- [ ] **Distribuciones de teclado**: solo existe LATAM. Agregar España y US-Internacional
- [x] **Mobile**: detectar que no hay teclado físico y mostrar un aviso en vez de una UI rota
- [ ] **Dominio propio** (hoy `typing-app-zeta-nine.vercel.app`; objetivo pendiente `typexorcist.marioaraya.com`, a renombrar)
- [ ] **Landing / meta**: `og:image` para que se vea bien al compartir por WhatsApp o redes, descripción, favicon final
- [ ] **Analítica privacy-friendly**: Plausible o Umami (sin banner de cookies)
- [ ] **Monitoreo de errores**: Sentry (plan free)

## 4. Diferenciación (por qué alguien la elegiría)

Competencia gratis y buena: Monkeytype, keybr, TypingClub. No competir de frente. El ángulo:

1. **Hecha para hispanohablantes**: teclado LATAM con colores por dedo, tildes y teclas muertas bien resueltas (la mayoría falla aquí)
2. **Tipear tus propios textos**: afirmaciones, frases para memorizar, material de estudio → "tipear para memorizar/meditar", no solo velocidad

## 5. Monetización

| Modelo | Esfuerzo | Ingreso esperable | Nota |
|---|---|---|---|
| Donación (Ko-fi / Buy Me a Coffee) | 1 hora | Muy bajo | Sirve para validar interés |
| **Pro por pago único** (~US$9–15) | Medio | El más realista para empezar | Recomendado como primer paso pago |
| Suscripción (~US$2–3/mes) | Medio-alto | Solo con valor recurrente | Ej: frases generadas con IA |
| App macOS paga (Tauri) | Alto | Bajo | Apple Developer US$99/año + notarización |
| Plan colegios / institutos | Muy alto | El de mayor potencial | Otro producto: panel del profesor, clases |
| Publicidad | Bajo | Casi nada | Arruina la UX. No |

### Qué va en Pro (lo gratis tiene que seguir siendo bueno)

- [ ] Sync en la nube entre dispositivos
- [ ] **Generar cajas de frases con IA** por tema (ya anotado en CURRENT.md; cuesta API → justifica cobrar)
- [ ] Historial y gráficos de progreso (WPM en el tiempo, teclas que mejoraron)
- [ ] Importar textos (PDF, libros, apuntes)
- [ ] Paquetes extra de sonidos y temas (complemento; esto solo no vende)

### Parte técnica de cobrar

- [ ] Procesador: **Lemon Squeezy** o **Paddle** (merchant of record: se encargan de impuestos y facturación internacional, buena opción desde Chile). Mercado Pago si el foco es solo LATAM
- [ ] Webhook → marcar `pro: true` en Supabase; revisar el estado en el cliente
- [ ] Proxy en el servidor para la API de IA (Vercel Function / Supabase Edge Function). La key nunca va en el frontend
- [ ] Rate limiting por usuario en el endpoint de IA

## 6. Orden recomendado

1. **Limpieza legal**: sacar Textorcist, renombrar, revisar la traducción bíblica, política de privacidad
2. **Primera visita**: contenido genérico, copy unificado, aviso mobile
3. **Lanzar gratis**: dominio, landing, `og:image`, analítica, Sentry
4. **Difundir**: r/programacion, r/chile, comunidades de mecanografía y de productividad/afirmaciones, Product Hunt en español
5. **Medir ~1 mes**. Si hay decenas de usuarios que vuelven → donación + Pro (IA + sync + progreso)
6. Sin tracción → no construir Pro; iterar sobre el ángulo o el nicho

## Expectativa realista

Unos dólares extra al mes, no para vivir de ella, salvo que aparezca un nicho fuerte (colegios, cursos de secretariado o digitación). Ventaja: costo de mantención casi cero (Vercel + Supabase en plan free).
