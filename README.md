# TypeXorcist

Touch-typing trainer built around the exorcism verses from **The Textorcist: The Story of Ray Bibbia**, plus Chilean sayings, biblical verses, dev-corporate-world one-liners, and world proverbs. Practice the exact lines you'll need to type under bullet-hell pressure — calmly, first.

## Categories

| Category | What it is |
|----------|------------|
| Game: The Textorcist | Exorcism verses from the actual game bosses |
| Dev Corporate World | Standup/sprint-planning one-liners |
| Versículos Bíblicos | Biblical verses |
| Dichos Chilenos | Chilean sayings |
| Dichos Globales | World proverbs (Spanish) |
| Mis Textos | Your own texts — pasted via modal, stored in `localStorage` |

## Features

- **Virtual LATAM keyboard** — finger-color coded, highlights the expected key
- **Key-error heatmap** — tracks your hardest keys and confusions across sessions (Results screen)
- **Category/text dropdowns** — jump to any text in any category without leaving the typing view
- **Auto-advance** — countdown to the next text on the Results screen; `SPACE` pauses/resumes it, `ENTER` jumps immediately
- **Configurable error sound** — off by default, toggle in Settings
- **Custom texts** — paste your own via the "Mis Textos" modal (blank line = new text, capped per-text length)
- **Per-text progress** — best WPM/accuracy persisted in `localStorage`

## Dev

```bash
npm run dev          # http://localhost:5173/
npm run build        # tsc + vite build → dist/
npm run typecheck    # tsc --noEmit
npm run test         # vitest run
npm run test:watch   # vitest watch mode
npm run fetch-texts  # regenerate src/data/texts.json from wiki (needs network)
```

Run a single test file:
```bash
npx vitest run src/lib/typing-engine.test.ts
```

## Stack

- **Preact** + Vite + TypeScript
- No router — a single `View` union in `app.tsx` switches screens
- No backend — everything (progress, custom texts, settings) lives in `localStorage`

## Architecture

```
texts.json (static, committed)
  → TextSelect (pick entry, "Mis Textos" modal)
  → TypingArea (typing session)
        ├── typing-engine.ts (pure state machine — no side effects)
        │     createState / applyKeystroke / computeStats
        ├── LiveStats (reads computed stats on each tick)
        └── Keyboard (virtual LATAM keyboard, finger-color coded)
  → Results (final stats, key-error heatmap, retry/next/back)
  → Settings (error sound toggle)
```

The typing engine (`src/lib/typing-engine.ts`) is pure and immutable — no imports, no side effects, no DOM/audio. Side effects (buzz sound, CSS shiver on wrong key) live in `TypingArea`.

## License

MIT
