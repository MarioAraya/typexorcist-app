# Implementation Plan: Textorcist Typing

Derived from `SPEC.md`. Build order is dependency-driven: data + pure logic
first (testable without UI), then UI, then polish.

## Components & Dependencies

```
scripts/fetch-texts.ts ──> src/data/texts.json
                                   │
lib/types.ts ──> lib/typing-engine.ts (pure, tested)
                                   │
                                   ▼
        components/TypingArea  +  LiveStats  +  Results  +  TextSelect
                                   │
                                   ▼
                              app.tsx (view state)
                                   │
                                   ▼
                          styles/theme.css + app.css (keybr-like look)
```

## Implementation Order

1. **Scaffold** — Vite + Preact + TS project, tooling (eslint, vitest, tsconfig
   strict). Verifiable: `npm run dev` serves a blank app, `npm test` runs.
2. **Data pipeline** — `fetch-texts.ts` + `<poem>` parser + `texts.json`.
   Build first: everything downstream needs real data and it's pure/testable.
3. **Typing engine** — pure keystroke reducer + WPM/accuracy in `lib/`. Fully
   unit tested with no DOM.
4. **Typing UI** — `TypingArea` renders a text and wires keystrokes to the
   engine; `LiveStats` HUD.
5. **Flow** — `TextSelect` (pick boss) → typing → `Results` → restart, via
   `app.tsx` view state.
6. **Visual polish** — theme, caret animation, per-char states; match references.

## Parallelizable vs Sequential

- **Parallel after scaffold:** data pipeline (2) and typing engine (3) are
  independent.
- **Sequential:** UI (4–5) depends on both 2 and 3; polish (6) is last.

## Risks & Mitigation

| Risk | Mitigation |
|---|---|
| Wiki API blocks/changes | Data fetched once and committed as `texts.json`; app never depends on network at runtime. |
| `<poem>`/wiki-markup parsing edge cases (links, italics) | Unit-test the parser against all 10 real pages; strip `[[...]]`/`''...''` markup explicitly. |
| Caret/layout shift jank while typing | Render text as fixed inline spans; move caret via absolute/transform, never reflow. |
| Multi-line verses (Open Question #2) | Default: flatten to spaces; isolate behind one function so behavior is easy to switch. |
| Preact JSX gotchas (`class`, event names) | Use `@preact/preset-vite`; lint rule for it. |

## Verification Checkpoints

- After 1: dev server + empty test run green.
- After 2: `texts.json` has 10 valid entries; parser tests pass.
- After 3: engine tests pass at 100% on `lib/`.
- After 4–5: manual run — select, type, see live stats, reach results.
- After 6: visual sign-off vs `docs/references/`; full build + typecheck + tests.
