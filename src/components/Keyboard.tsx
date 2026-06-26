/**
 * Virtual keyboard — Spanish LATAM layout, finger-color coded.
 * Color scheme matches keybr.com: olive=l-pinky, gold=ring, orange=middle,
 * slate-blue=l-index, purple=r-index, bright-green=r-pinky, red=thumb.
 */

type Finger =
  | "l-pinky" | "l-ring" | "l-middle" | "l-index" | "l-thumb"
  | "thumb"
  | "r-index" | "r-middle" | "r-ring" | "r-pinky" | "r-thumb";

interface KeyDef {
  label: string;
  keys: string[];
  finger: Finger;
  width?: number;
  modifier?: true;
  homing?: true;
}

// ── Layout rows (Spanish LATAM) ───────────────────────────────────────────────
// Number-row finger assignments per keybr.com reference:
//   1–2 = l-pinky, 3 = l-ring, 4 = l-middle, 5–6 = l-index,
//   7 = r-index, 8 = r-middle, 9 = r-ring, 0/¿ = r-pinky

const ROW1: KeyDef[] = [
  { label: "|°",  keys: ["|","°"],     finger: "l-pinky" },
  { label: "1!",  keys: ["1","!"],     finger: "l-pinky" },
  { label: "2\"", keys: ["2",'"'],     finger: "l-pinky" },
  { label: "3#",  keys: ["3","#"],     finger: "l-ring" },
  { label: "4$",  keys: ["4","$"],     finger: "l-middle" },
  { label: "5%",  keys: ["5","%"],     finger: "l-index" },
  { label: "6&",  keys: ["6","&"],     finger: "l-index" },
  { label: "7/",  keys: ["7","/"],     finger: "r-index" },
  { label: "8(",  keys: ["8","("],     finger: "r-middle" },
  { label: "9)",  keys: ["9",")"],     finger: "r-ring" },
  { label: "0=",  keys: ["0","="],     finger: "r-pinky" },
  { label: "'?",  keys: ["'","?"],     finger: "r-pinky" },
  { label: "¿¡",  keys: ["¿","¡"],     finger: "r-pinky" },
  { label: "⌫",   keys: ["Backspace"], finger: "r-pinky", width: 2, modifier: true },
];

const ROW2: KeyDef[] = [
  { label: "Tab",  keys: ["Tab"],      finger: "l-pinky", width: 1.5, modifier: true },
  { label: "Q",    keys: ["q","Q"],    finger: "l-pinky" },
  { label: "W",    keys: ["w","W"],    finger: "l-ring" },
  { label: "E",    keys: ["e","E"],    finger: "l-middle" },
  { label: "R",    keys: ["r","R"],    finger: "l-index" },
  { label: "T",    keys: ["t","T"],    finger: "l-index" },
  { label: "Y",    keys: ["y","Y"],    finger: "r-index" },
  { label: "U",    keys: ["u","U"],    finger: "r-index" },
  { label: "I",    keys: ["i","I"],    finger: "r-middle" },
  { label: "O",    keys: ["o","O"],    finger: "r-ring" },
  { label: "P",    keys: ["p","P"],    finger: "r-pinky" },
  { label: "´`",   keys: ["´","`"],    finger: "r-pinky" },
  { label: "+*",   keys: ["+","*"],    finger: "r-pinky" },
  { label: "↵",    keys: ["Enter"],    finger: "r-pinky", width: 1.5, modifier: true },
];

const ROW3: KeyDef[] = [
  { label: "Caps", keys: ["CapsLock"], finger: "l-pinky", width: 1.75, modifier: true },
  { label: "A",    keys: ["a","A"],    finger: "l-pinky" },
  { label: "S",    keys: ["s","S"],    finger: "l-ring" },
  { label: "D",    keys: ["d","D"],    finger: "l-middle" },
  { label: "F",    keys: ["f","F"],    finger: "l-index",  homing: true },
  { label: "G",    keys: ["g","G"],    finger: "l-index" },
  { label: "H",    keys: ["h","H"],    finger: "r-index" },
  { label: "J",    keys: ["j","J"],    finger: "r-index",  homing: true },
  { label: "K",    keys: ["k","K"],    finger: "r-middle" },
  { label: "L",    keys: ["l","L"],    finger: "r-ring" },
  { label: "Ñ",    keys: ["ñ","Ñ"],    finger: "r-pinky" },
  { label: "{[",   keys: ["{","["],    finger: "r-pinky" },
  { label: "}]",   keys: ["}","]"],    finger: "r-pinky" },
];

const ROW4: KeyDef[] = [
  { label: "⇧",   keys: ["Shift"],    finger: "l-pinky", width: 2.25, modifier: true },
  { label: "Z",   keys: ["z","Z"],    finger: "l-pinky" },
  { label: "X",   keys: ["x","X"],    finger: "l-ring" },
  { label: "C",   keys: ["c","C"],    finger: "l-middle" },
  { label: "V",   keys: ["v","V"],    finger: "l-index" },
  { label: "B",   keys: ["b","B"],    finger: "l-index" },
  { label: "N",   keys: ["n","N"],    finger: "r-index" },
  { label: "M",   keys: ["m","M"],    finger: "r-index" },
  { label: ",;",  keys: [",",";"],    finger: "r-middle" },
  { label: ".:",  keys: [".",":"],    finger: "r-ring" },
  { label: "-_",  keys: ["-","_"],    finger: "r-pinky" },
  { label: "⇧",   keys: ["Shift"],    finger: "r-pinky", width: 2.75, modifier: true },
];

const ROW5: KeyDef[] = [
  { label: "Ctrl",  keys: ["Control"],  finger: "l-pinky", width: 1.5, modifier: true },
  { label: "Alt",   keys: ["Alt"],      finger: "l-thumb", width: 1.5, modifier: true },
  { label: " ",     keys: [" "],        finger: "thumb",   width: 7,   modifier: true },
  { label: "AltGr", keys: ["AltGraph"], finger: "r-thumb", width: 1.5, modifier: true },
  { label: "Ctrl",  keys: ["Control"],  finger: "r-pinky", width: 1.5, modifier: true },
];

const ROWS = [ROW1, ROW2, ROW3, ROW4, ROW5];

// ── Component ─────────────────────────────────────────────────────────────────

interface KeyboardProps {
  expectedKey: string | null;
  pressedKey: string | null;
}

function matchesKey(keyDef: KeyDef, key: string | null): boolean {
  if (key === null) return false;
  return keyDef.keys.some(
    (k) => k === key || k.toLowerCase() === key.toLowerCase(),
  );
}

export function Keyboard({ expectedKey, pressedKey }: KeyboardProps) {
  return (
    <div class="kb" aria-hidden="true">
      {ROWS.map((row, ri) => (
        <div key={ri} class="kb-row">
          {row.map((k, ki) => {
            const isExpected = matchesKey(k, expectedKey);
            const isPressed = matchesKey(k, pressedKey);
            return (
              <div
                key={ki}
                class="kb-key"
                data-finger={k.finger}
                data-modifier={k.modifier ? "true" : "false"}
                data-homing={k.homing ? "true" : "false"}
                data-expected={isExpected ? "true" : "false"}
                data-pressed={isPressed ? "true" : "false"}
                style={k.width ? `flex: ${k.width}` : undefined}
              >
                <span class="kb-label">{k.label}</span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
