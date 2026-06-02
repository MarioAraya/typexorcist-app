# Current development state

Last updated: 2026-06-02

## Shipped features

### Stuck mode (`stuck-mode`)
Wrong key blocks progress at that character position.

**Behavior:**
- Wrong key → `stuckKey` set on `TypingState`, cursor stays, `errorCount++` (1 per position)
- `TypingArea` detects new `stuckKey` → plays Web Audio buzz (sawtooth ~130Hz, 180ms)
- Stuck char: red ring outline + shiver CSS animation
- Ghost key (wrong char) shown as small faded label below the stuck char
- Second wrong key at same position: updates ghost, no new error
- Correct key while stuck: advance normally, clear stuckKey
- Backspace while stuck: clears stuckKey without going back

**Files:**
- `src/lib/types.ts` — `stuckKey: string | null` added to `TypingState`
- `src/lib/typing-engine.ts` — stuck-mode logic in `applyKeystroke`; accuracy = `keystrokes / (keystrokes + errorCount)`
- `src/components/TypingArea.tsx` — stuck detection, sound, ghost overlay, `data-stuck` attr
- `src/styles/app.css` / `theme.css` — stuck ring, shiver animation, ghost key styles

---

### Virtual keyboard — Spanish LATAM, keybr.com color scheme

**Behavior:**
- Full 5-row LATAM layout (`Keyboard.tsx`)
- Finger colors match keybr.com: olive=l-pinky, gold=l-ring, orange=l-middle, slate-blue=l-index, purple=r-index, gold=r-middle, olive=r-ring, bright-green=r-pinky, red=thumb
- l-index and r-index are **different colors** (slate vs purple)
- Expected next key: accent highlight + glow hint
- Physically pressed key: push-down translateY animation
- `aria-hidden` — decorative, no focus needed

**Files:**
- `src/components/Keyboard.tsx` — full LATAM layout, `KeyDef` typed, per-finger assignment
- `src/components/TypingArea.tsx` — passes `expectedKey` + `pressedKey` to `Keyboard`
- `src/styles/app.css` / `theme.css` — `.kb` layout, 9 distinct finger color vars

---

### Enter key support for newline verses

User edit (2026-06-02): `TypingArea.tsx` now maps physical `Enter` → `"\n"` engine key so multi-line verses can be typed with Enter between lines.

**Change:** `onKeyDown` filter extended to accept `"Enter"`; `engineKey = e.key === "Enter" ? "\n" : e.key`.

---

## Known limitations / next steps

- `color-mix()` requires Chrome 111+ / Firefox 113+ — no fallback for older browsers
- Keyboard shows primary key labels only; shifted chars (e.g. `!` from `1`) not separately highlighted for expected-key hint
- No `eslint` config committed — `npm run lint` will fail if added to CI
- SPEC open question resolved: user chose **Enter required** between verse lines (not flattened to spaces)

## Architecture note

`stuckKey` lives in pure engine state (not component state) — fully testable without DOM. Sound and CSS effects are side-effects in `TypingArea` triggered by `stuckKey` transitions.
