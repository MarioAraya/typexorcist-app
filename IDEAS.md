# IDEAS — Textorcist Typing

Backlog de features e ideas discutidas. No comprometidas, solo registradas.

---

## Temas de color (como keybr.com)

keybr tiene: System, Light, Dark, Gray, Yellow, Garden, Coffee, Chocolate, Honey, Custom.

Prioritarios: **Light**, **Yellow**, **Coffee**.

Implementación sugerida:
- `data-theme` en `<html>` o `<body>`
- Cada tema sobreescribe las CSS vars de `theme.css`
- Picker de tema en header (ícono de paleta o sol/luna)
- Guardar preferencia en `localStorage`

Paletas de referencia:
| Tema    | `--bg`    | `--fg`    | `--bg-raised` | `--accent` |
|---------|-----------|-----------|---------------|------------|
| Light   | `#f5f5f0` | `#1a1a1a` | `#ebebeb`     | `#d4a017`  |
| Yellow  | `#fdf6dc` | `#2a2000` | `#f5e8b0`     | `#b8860b`  |
| Coffee  | `#2c1e14` | `#e8d5c0` | `#3d2b1f`     | `#c8905a`  |

El teclado en tema Light/Yellow debería tener fondo gris claro (como keybr) y texto oscuro en las teclas.

---

## Categorías de texto nuevas

### Juegos con textos para tipear

| Juego | Tipo de texto | Valor de práctica |
|---|---|---|
| **Epistory – Typing Chronicles** | Narrativo en verso, fantasía | Fluido, largo, buen ritmo |
| **Nanotale** | Mismo motor que Epistory, más denso | Vocabulario rico |
| **The Typing of the Dead: Overkill** | Frases cortas absurdas/random | Reactividad, burst speed |
| **QWERTY Warriors** | Palabras sueltas rápidas | Speed puro |

Formato sugerido: `category: "epistory"` en `texts.json`, misma estructura que `verse`.

### IT / Tech corporativo

| category | Concepto | Entrena |
|---|---|---|
| `git` | Commit messages reales (conventional commits con body largo), PR descriptions | Verbos imperativos, inglés técnico |
| `bash` | One-liners con pipes, scripts comunes, `kubectl`, `docker`, `terraform` | Caracteres especiales: `\|`, `>`, `--`, `&&` |
| `postmortem` | Incidentes con timeline y RCA | Prosa técnica larga, precisión |
| `jira` | Tickets con Acceptance Criteria bien escritos | Formato estructurado |
| `adr` | Architecture Decision Records | Argumentación técnica densa |
| `errors` | Stack traces y mensajes de error reales (Python, JS, Java) | Símbolos, rutas, números |
| `devops` | YAML de K8s / Docker Compose / GitHub Actions | Indentación, colons, guiones |
| `security` | CVE descriptions, threat model language, pentest findings | Inglés técnico específico |

Roles cubiertos: dev, DevOps/SRE, PM, tech lead, security.

---

## Nuevo modo de juego: Typing of the Dead clone

### Concepto

Zombies caminan desde la derecha hacia el jugador. Cada zombie tiene una palabra. Tipear la palabra correcta mata al zombie. Si llega al borde izquierdo → pierdes una vida.

### Estado del juego

```typescript
interface Zombie {
  id: string
  word: string
  x: number        // 0..1 (porcentaje de pantalla)
  speed: number    // unidades/segundo
  hp: number       // 1 normal, 3+ para boss
  lane: number     // 0..4 carril vertical
}

interface GameState {
  zombies: Zombie[]
  lives: number              // empieza en 3
  score: number
  wave: number
  typed: string              // buffer actual
  activeZombieId: string | null  // zombie con match parcial
  phase: "playing" | "dead" | "wave-clear"
}
```

### Lógica de targeting

```
Cada keystroke:
  1. typed += key
  2. zombie con .word === typed → kill, reset typed
  3. zombie con .word.startsWith(typed) → set activeZombieId (el más cercano)
  4. ninguno matchea → typed = "" + sonido de error
```

Ambigüedad intencional: dos zombies con prefijo igual → presión de elección.

### Game loop

```typescript
function tick(delta: number, state: GameState): GameState {
  const moved = state.zombies.map(z => ({ ...z, x: z.x - z.speed * delta }))
  const reached = moved.filter(z => z.x <= 0)
  const alive   = moved.filter(z => z.x > 0)
  return {
    ...state,
    zombies: alive,
    lives: state.lives - reached.length,
    phase: state.lives - reached.length <= 0 ? "dead" : state.phase,
  }
}
```

### Oleadas

```typescript
const WAVES = [
  { count: 5,  speed: 0.03, wordLen: "short"  },   // 3-4 letras
  { count: 8,  speed: 0.04, wordLen: "medium" },   // 5-7 letras
  { count: 12, speed: 0.06, wordLen: "long"   },   // 8+ letras
  { count: 3,  speed: 0.02, wordLen: "boss", hp: 3 },  // boss: 3 hits
]
// speed += wave * 0.15 cada oleada
```

**Boss mechanic**: zombie con 3 palabras en secuencia; cada hit lo frena. Necesario tipear las 3 para matarlo.

### Stack técnico sugerido

| Layer | Opción | Notas |
|---|---|---|
| Render | CSS `position:absolute` + `transition` | MVP rápido |
| Render alternativo | Canvas 2D | Si se quieren partículas/sangre |
| Framework | Preact (ya existe) | Reusar todo |
| Words | `texts.json` spliteado por palabras | Reusar corpus |
| Audio | Web Audio API | Reusar `playStuckSound()` |
| Loop | `requestAnimationFrame` en `useEffect` | Estándar |

### Lo reutilizable de esta app

- `typing-engine.ts` — lógica de match y error similar
- `Keyboard.tsx` — hint de próxima tecla
- `texts.json` — palabras del corpus existente
- `playStuckSound()` — error audio
- Tema CSS oscuro completo

### Plan MVP

```
Día 1: game loop + zombies moviéndose en CSS + typing detection + kill
Día 2: oleadas + vidas + score + game over + wave-clear screen
```

---

## Otras ideas de features para la app actual

- **Modo carrera contra reloj** — tipear lo más rápido posible en 60s, score por palabras completadas
- **Modo error-cero** — cualquier error reinicia el texto (modo masoquista)
- **Leaderboard local** — top 3 WPM por texto en localStorage (ya hay base con `progress.ts`)
- **Resaltado por dedo** — colorear el texto según qué dedo usa cada letra (reusar colores del teclado)
- **Estadísticas de letras lentas** — post-sesión, mostrar qué caracteres tardaste más
- **Modo oscuro/claro** — ya tiene variables CSS, fácil de agregar toggle
- **Export de stats** — CSV de sesiones para análisis externo
