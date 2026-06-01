# Testing — TDD Status

This project is built test-first. Tests are written from `SPEC.md` **before**
the implementation, so they start RED (failing) and turn GREEN as code lands.

## Current state: RED (expected)

```
npm test  →  18 failed (18)   — all fail with "Error: not implemented"
```

The two pure modules under test have **stub implementations** that throw
`not implemented`. The tests fully describe the expected behavior; filling the
stubs is the "arranca"/implement step (tasks T2 and T4 in `TASKS.md`).

## What is specced enough to test before implementation

| Module | Test file | Source of truth | Why testable now |
|---|---|---|---|
| `scripts/parse-poem.ts` | `scripts/parse-poem.test.ts` | SPEC → Data Source extraction rule + **real wikitext fixtures** (Caesar, Magda) fetched from the MediaWiki API | Deterministic string transform; no DOM/network. |
| `src/lib/typing-engine.ts` | `src/lib/typing-engine.test.ts` | SPEC → Code Style formulas (WPM = chars/5/min) + keystroke rules | Pure functions; no DOM/timers (time passed in as `now`). |

UI components (`TypingArea`, `LiveStats`, `Results`, T5–T8) are **not** test-first
here — they need a DOM (`jsdom` + `@testing-library/preact`). They get tests
during their own tasks, once the pure core is GREEN.

## Test contract summary

**`parsePoem(wikitext)`** — extracts the `<poem>` verse under `== Text ==`:
- joins multi-line verses with `\n`
- trims trailing whitespace per line
- strips `[[link]]` / `[[target|display]]` (keeps display), `''italics''`, `__TOC__`
- Caesar verse length === 63 (matches page `character_count`)

**typing-engine** (state shape in `src/lib/types.ts`):
- `createState(text)` — cursor 0, all entries `pending`, zeroed counters, null timers
- `applyKeystroke(state, key, now)`:
  - correct char → entry `correct`, cursor++, keystrokes++, starts timer on first key
  - wrong char → entry `incorrect`, errorCount++, still advances
  - `Backspace` → cursor--, entry back to `pending`, counters unchanged; no-op at cursor 0
  - last char → sets `completedAt`; keystrokes after completion are ignored
- `computeWpm(correctChars, elapsedMs)` — `chars/5/min`; 0 if elapsed ≤ 0
- `computeAccuracy(correct, total)` — `correct/total*100`; 100 when total 0
- `computeStats(state, now)` — derives wpm, accuracy, elapsedSeconds, errors

## How to go GREEN

1. Implement `parsePoem` until `parse-poem.test.ts` passes.
2. Implement the engine functions until `typing-engine.test.ts` passes.
3. `npm test` → all green; then `npm run typecheck`.
4. Only then build the data pipeline (`fetch-texts`) and the UI.

## Commands

```
npm test          # run once (CI)
npm run test:watch
npm run typecheck
```
