# Current development state

Last updated: 2026-06-01

## Shipped features (this session)

### Stuck mode (`stuck-mode`)
Wrong key blocks progress at that character position.

**Behavior:**
- Wrong key → `stuckKey` set on `TypingState`, cursor stays, `errorCount++`
- `TypingArea` detects new `stuckKey` → plays Web Audio buzz (sawtooth ~130Hz, 180ms)
- Stuck char gets red outline + shiver CSS animation
- Ghost key (the wrong char) shown as small faded label below the stuck char
- Second wrong key → updates ghost, no new error count
- Correct key → advance normally, clear stuckKey
- Backspace while stuck → clears stuckKey without going back

**Changed files:**
- `src/lib/types.ts` — added `stuckKey: string | null` to `TypingState`
- `src/lib/typing-engine.ts` — new stuck-mode logic in `applyKeystroke`; accuracy formula changed to `keystrokes / (keystrokes + errorCount)` (1 error per position)
- `src/components/TypingArea.tsx` — stuck detection, sound, ghost overlay, `data-stuck` attr
- `src/styles/app.css` / `theme.css` — stuck ring, shiver animation, ghost key style

---

### Virtual keyboard (`virtual-keyboard`)
Spanish LATAM keyboard displayed below the typing surface.

**Behavior:**
- All keys color-coded by finger (pink=pinky, orange=ring, yellow=middle, green=index, blue=thumb)
- Expected next key highlighted bright (accent color + glow)
- Physically pressed key animates with press-down translateY
- `aria-hidden` — decorative only, no focus/interaction needed

**Changed files:**
- `src/components/Keyboard.tsx` — new component, full LATAM layout (5 rows, `KeyDef` typed)
- `src/components/TypingArea.tsx` — passes `expectedKey` + `pressedKey` to `Keyboard`
- `src/styles/app.css` / `theme.css` — `.kb` layout, finger color vars, expected/pressed states

---

## Known limitations / next steps

- `color-mix()` requires Chrome 111+/Firefox 113+ — fallback to static tint if older browser support needed
- Keyboard shows *physical* key labels; shifted chars (e.g. `!` from `1`) not separately highlighted
- `ñ`/accented chars in verse text: expected-key highlight works for `ñ` but the ghost overlay may show Unicode as narrow — test on real text
- No `eslint` config committed yet — `npm run lint` will error if added to CI

## Architecture note

`stuckKey` lives in pure engine state (not component state) so it's fully testable without DOM. Sound and visual effects are side-effects in `TypingArea` triggered by `stuckKey` transitions.
