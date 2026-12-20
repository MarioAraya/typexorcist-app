# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # dev server → http://localhost:5173/
npm run build        # tsc + vite build → dist/
npm run typecheck    # tsc --noEmit (no emit)
npm run test         # vitest run (single pass)
npm run test:watch   # vitest watch mode
```

Run a single test file:
```bash
npx vitest run src/lib/typing-engine.test.ts
```

Coverage (only `src/lib/**` is tracked):
```bash
npx vitest run --coverage
```

## Architecture

Single-page Preact app (**Teclea**, installable PWA). No router library — `app.tsx` owns a `View` union type (`select | type | results`) and switches components directly.

### Data flow

```
texts.json (static, committed)
  → TextSelect (pick entry)
  → TypingArea (typing session)
      ├── typing-engine.ts (pure state machine — no side effects)
      │     createState / applyKeystroke / computeStats
      ├── LiveStats (reads computed stats on each tick)
      └── Keyboard (virtual LATAM keyboard, finger-color coded)
  → Results (final stats + retry/next/back)
```

### Engine contract (`src/lib/typing-engine.ts`)

Pure functions, no imports, no side effects. `TypingState` is immutable — every function returns a new object. Key rules:
- Wrong key → stuck (`stuckKey !== null`); cursor doesn't advance
- While stuck: correct key advances + clears, Backspace clears without advancing, wrong key updates `stuckKey` but **no new error**
- 1 error per cursor position max
- `Enter` keystroke maps to `"\n"` in the engine (done in `TypingArea`)

Side effects (buzz sound, CSS shiver) live in `TypingArea`, not the engine.

### Key design decisions

- `texts.json` is hand-maintained and committed. Never add third-party copyrighted text (the old Textorcist wiki scraper was removed for that reason). App name is **Teclea**; localStorage keys keep the legacy `textorcist:` prefix for data compatibility — don't rename them
- `color-mix()` in CSS requires Chrome 111+ / Firefox 113+
- `vitest.config.ts` sets `environment: "node"` globally; `TypingArea.test.tsx` overrides to `happy-dom` via `@vitest-environment happy-dom` docblock
- No ESLint config exists — `npm run lint` would fail; don't add or run it without adding config first
- `main` branch, no PR workflow
