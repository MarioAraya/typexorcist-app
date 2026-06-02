# Spec: Textorcist Typing

## Objective

A touch-typing practice web app where the user types the in-game "exorcism texts"
from *The Textorcist*. The user picks a boss, the boss's verse appears, and they
type it character-by-character with live feedback (correct/incorrect/current
caret), WPM, and accuracy — visually modern, inspired by [keybr.com](https://www.keybr.com).

**User:** Someone practicing touch typing who wants short, themed passages
(10 fixed verses) rather than random word drills.

**Success looks like:**
- User selects one of the 10 Textorcist texts and types it through.
- Live per-character highlighting: untyped (dim), correct (normal), incorrect
  (red), and a blinking caret at the current position.
- Live stats: WPM, accuracy %, error count, elapsed time.
- On completion, a results summary with final WPM/accuracy and a restart action.
- Looks polished and modern (keybr-like), not a default-styled prototype.

## Tech Stack

- **Build:** Vite 5
- **UI:** Preact 10 + TypeScript 5 (`@preact/preset-vite`)
- **Styling:** Plain CSS with CSS custom properties (no UI framework — keep bundle small)
- **State:** Preact hooks (`useState`/`useReducer`); no external state lib
- **Data:** Static `src/data/texts.json`, generated at build/dev-prep time by a
  Node script that pulls from the Textorcist wiki MediaWiki API.

Rationale: a typing app is fully client-side. Preact keeps the bundle tiny and
the API is React-compatible. No backend, no SSR.

## Data Source

Texts come from the Textorcist Fandom wiki. Direct page scraping is **blocked
(HTTP 403)**; the **MediaWiki API works**:

```
https://textorcist.fandom.com/api.php?action=parse&page=<Boss>%2FText&format=json&prop=wikitext
```

The 10 boss text subpages (in chronological game order):

1. Caesar the Thief/Text
2. Magda the Possessed/Text
3. Matthew the Gangster/Text
4. Enoch Varg The Devil's Son/Text
5. Mother Superior/Text
6. Ray's Master/Text
7. Head Guard Furius/Text
8. Cardinal/Text
9. Laurentius IV/Text
10. Lilith/Text

Each page's wikitext has a `{{text|character_count=...}}` template and a
`== Text ==` section whose verse lives inside a `<poem>...</poem>` block.

**Extraction rule:** take the content between `<poem>` and `</poem>` under the
`== Text ==` heading; strip wiki markup; collapse trailing whitespace per line;
join lines with `\n`. Store the result plus metadata.

`texts.json` schema:

```json
[
  {
    "id": "caesar-the-thief",
    "boss": "Caesar the Thief",
    "order": 1,
    "characterCount": 63,
    "text": "shut up\nredeem yourself at once\nwretched soul cease your existence of crime"
  }
]
```

The fetch is done **once at dev/build prep** (`npm run fetch-texts`), not at
runtime — the API blocks browsers via CORS and the content is static.

## Commands

```
Install:      npm install
Fetch texts:  npm run fetch-texts     # writes src/data/texts.json
Dev:          npm run dev             # vite dev server
Build:        npm run build           # tsc + vite build -> dist/
Preview:      npm run preview         # serve built dist/
Lint:         npm run lint            # eslint
Typecheck:    npm run typecheck       # tsc --noEmit
Test:         npm test                # vitest run
Test (watch): npm run test:watch
```

## Project Structure

```
typing-app/
  docs/
    SPEC.md                 → this file
    PLAN.md                 → implementation plan
    TASKS.md                → task breakdown
    references/             → UI reference screenshots (keybr, source wiki)
  scripts/
    fetch-texts.ts          → pulls 10 texts via MediaWiki API -> src/data/texts.json
  src/
    main.tsx                → app entry
    app.tsx                 → root component, view routing (select <-> type <-> results)
    data/
      texts.json            → generated text data (committed)
    components/
      TextSelect.tsx        → boss/text picker screen
      TypingArea.tsx        → the typing surface + caret + per-char coloring
      LiveStats.tsx         → WPM / accuracy / time HUD
      Results.tsx           → end-of-run summary
    lib/
      typing-engine.ts      → pure logic: keystroke -> state, WPM/accuracy calc
      types.ts              → shared TS types
    styles/
      theme.css             → CSS variables (colors, fonts, spacing)
      app.css               → layout + component styles
  index.html
  package.json
  tsconfig.json
  vite.config.ts
```

## Code Style

- TypeScript strict mode. Explicit types on exported functions and props.
- Functional components, named exports, hooks for state.
- Pure logic (WPM, accuracy, keystroke reduction) lives in `lib/` and is unit
  tested independently of the DOM.

```tsx
// components/LiveStats.tsx
import type { Stats } from "../lib/types";

interface LiveStatsProps {
  stats: Stats;
}

export function LiveStats({ stats }: LiveStatsProps) {
  return (
    <div class="live-stats" role="status" aria-live="polite">
      <Stat label="wpm" value={Math.round(stats.wpm)} />
      <Stat label="acc" value={`${Math.round(stats.accuracy)}%`} />
      <Stat label="time" value={`${stats.elapsedSeconds}s`} />
    </div>
  );
}
```

```ts
// lib/typing-engine.ts — pure, testable
export function computeWpm(correctChars: number, elapsedMs: number): number {
  if (elapsedMs <= 0) return 0;
  const minutes = elapsedMs / 60000;
  return correctChars / 5 / minutes; // standard: 5 chars = 1 word
}
```

Note: Preact JSX uses `class` (not `className`).

## Visual Design

Target: modern, focused, keybr-like (see `docs/references/`).

- Dark theme default; large monospace typing area centered on screen.
- Minimal chrome — the text is the hero. Stats as a quiet HUD.
- Per-character states: untyped = muted/low-contrast; correct = full-contrast;
  incorrect = red (+ red underline); current char = blinking caret/underline.
- Smooth caret motion, no layout shift as the user types.
- System monospace stack or a single self-hosted mono font (e.g. JetBrains Mono).

## Testing Strategy

- **Framework:** Vitest.
- **Unit (priority):** `lib/typing-engine.ts` and `scripts/fetch-texts` parser —
  WPM math, accuracy math, keystroke state transitions, `<poem>` extraction.
- **Component:** `@testing-library/preact` for `TypingArea` keystroke handling
  and `Results` rendering.
- **Coverage:** 100% on `lib/` pure functions; components cover happy path +
  error-char path.
- Tests live next to source as `*.test.ts(x)`.

## Boundaries

- **Always:** run `npm run typecheck` + `npm test` before committing; keep typing
  logic pure and tested; commit `texts.json` so the app builds without network.
- **Ask first:** adding any runtime dependency beyond Preact; changing the text
  data schema; adding a backend or persistence.
- **Never:** fetch the wiki at app runtime; commit secrets; remove failing tests
  to make CI green; hardcode the verses by hand (always via the fetch script).

## Success Criteria

- [x] `npm run fetch-texts` produces `src/data/texts.json` with all 10 texts,
      each with non-empty `text` and correct `characterCount`.
- [x] `npm run dev` serves an app where selecting a text and typing it shows
      live per-character coloring and a moving caret.
- [x] WPM and accuracy update live and match the unit-tested formulas.
- [x] Completing a text shows a results screen with final stats + restart.
- [x] `npm run build` succeeds; `npm run typecheck` and `npm test` pass.
- [x] UI matches the dark, minimal, keybr-like reference (subjective sign-off).

## Open Questions — resolved

1. **Screenshots:** reference images in `docs/references/` are optional; visual
   sign-off is done interactively against the running dev server.
2. **Newlines in verses:** ~~render as spaces~~. **Resolved:** user must press
   `Enter` between verse lines. `↵` glyph shown in typing area; TypingArea maps
   physical `Enter` → `"\n"` engine key.
3. **Persistence:** localStorage best scores — out of scope v1.

## Post-v1 features (shipped beyond original spec)

- **Stuck mode:** wrong key blocks cursor, plays buzz, shows ghost key + shiver animation.
- **Virtual keyboard:** Spanish LATAM layout with keybr.com finger color scheme;
  expected-key hint highlight; pressed-key animation.
- **Enter key support:** multi-line verses typed with Enter between lines.
