# Tasks: Textorcist Typing

Ordered by dependency. Each task ≤ ~5 files and ends with a verification step.
Mark `[x]` when acceptance + verify both pass.

## Phase 1 — Scaffold

- [ ] **T1. Init Vite + Preact + TS project**
  - Acceptance: project boots; strict TS; eslint + vitest configured.
  - Verify: `npm run dev` serves a page; `npm run typecheck` and `npm test`
    exit 0 (empty test ok).
  - Files: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`,
    `src/main.tsx`, `src/app.tsx`.

## Phase 2 — Data pipeline

- [ ] **T2. Wiki `<poem>` parser (pure)**
  - Acceptance: `parsePoem(wikitext)` returns clean verse text; strips `[[..]]`,
    `''..''`, `__TOC__`; preserves/normalizes line breaks.
  - Verify: unit tests against saved wikitext of ≥3 of the 10 pages pass.
  - Files: `scripts/parse-poem.ts`, `scripts/parse-poem.test.ts`.

- [ ] **T3. Fetch script → `texts.json`**
  - Acceptance: `npm run fetch-texts` pulls all 10 pages via MediaWiki API and
    writes `src/data/texts.json` matching the SPEC schema.
  - Verify: file has 10 entries, every `text` non-empty, `characterCount` set.
  - Files: `scripts/fetch-texts.ts`, `package.json` (script), `src/data/texts.json`.

## Phase 3 — Typing engine

- [ ] **T4. Types + keystroke reducer (pure)**
  - Acceptance: `applyKeystroke(state, key)` advances index, flags correct/
    incorrect, counts errors; `computeWpm`/`computeAccuracy` per SPEC formulas.
  - Verify: unit tests cover correct char, wrong char, backspace, completion;
    100% coverage on `lib/`.
  - Files: `src/lib/types.ts`, `src/lib/typing-engine.ts`,
    `src/lib/typing-engine.test.ts`.

## Phase 4 — Typing UI

- [ ] **T5. TypingArea component**
  - Acceptance: renders a text as per-char spans with states (untyped/correct/
    incorrect/current); captures keystrokes; drives the engine.
  - Verify: `@testing-library/preact` test — typing correct vs wrong char sets
    expected classes; manual: caret moves with no layout shift.
  - Files: `src/components/TypingArea.tsx`, `src/components/TypingArea.test.tsx`.

- [ ] **T6. LiveStats HUD**
  - Acceptance: shows live WPM, accuracy %, elapsed time from engine state.
  - Verify: component test renders values; manual: updates while typing.
  - Files: `src/components/LiveStats.tsx`.

## Phase 5 — Flow

- [ ] **T7. TextSelect screen**
  - Acceptance: lists all 10 texts (boss + order + char count); selecting one
    starts a typing session.
  - Verify: manual — all 10 appear; click loads that verse.
  - Files: `src/components/TextSelect.tsx`.

- [ ] **T8. Results + view routing**
  - Acceptance: on completion show final WPM/accuracy/errors + restart and
    back-to-select; `app.tsx` manages select → type → results state.
  - Verify: manual — finish a text, see results, restart works.
  - Files: `src/app.tsx`, `src/components/Results.tsx`.

## Phase 6 — Visual polish

- [ ] **T9. Theme + keybr-like styling**
  - Acceptance: dark theme, centered mono typing area, blinking caret, smooth
    per-char states, no layout shift; matches `docs/references/`.
  - Verify: visual sign-off; `npm run build` + `typecheck` + `test` all pass.
  - Files: `src/styles/theme.css`, `src/styles/app.css`.

## Out of scope (v1)

- localStorage best scores, word/drill mode, sound, multiplayer.
