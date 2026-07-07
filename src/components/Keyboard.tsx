/**
 * Virtual keyboard — Spanish LATAM layout, finger-color coded.
 * Color scheme matches keybr.com: olive=l-pinky, gold=ring, orange=middle,
 * slate-blue=l-index, purple=r-index, bright-green=r-pinky, red=thumb.
 */

import { useLayoutEffect, useRef, useState } from "preact/hooks";
import type { Confusion } from "../lib/key-stats";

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
  /** expected char (lowercased) → error count, drawn as heat circles. */
  errorCounts?: Record<string, number>;
  /** top expected→actual mix-ups, drawn as curved arrows between keys. */
  confusions?: Confusion[];
}

function matchesKey(keyDef: KeyDef, key: string | null): boolean {
  if (key === null) return false;
  return keyDef.keys.some(
    (k) => k === key || k.toLowerCase() === key.toLowerCase(),
  );
}

/** First letter/digit key (lowercased) this KeyDef represents, for heatmap lookups. */
function baseChar(k: KeyDef): string | null {
  if (k.modifier) return null;
  return k.keys[0]?.toLowerCase() ?? null;
}

interface Point {
  x: number;
  y: number;
}

export function Keyboard({ expectedKey, pressedKey, errorCounts, confusions }: KeyboardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [positions, setPositions] = useState<Record<string, Point>>({});
  const hasOverlay = !!errorCounts || !!(confusions && confusions.length > 0);

  useLayoutEffect(() => {
    if (!hasOverlay || !containerRef.current) return;
    const container = containerRef.current;

    function measure() {
      const containerRect = container.getBoundingClientRect();
      const next: Record<string, Point> = {};
      container.querySelectorAll<HTMLElement>("[data-heat-char]").forEach((el) => {
        const rect = el.getBoundingClientRect();
        const ch = el.dataset.heatChar;
        if (!ch) return;
        next[ch] = {
          x: rect.left - containerRect.left + rect.width / 2,
          y: rect.top - containerRect.top + rect.height / 2,
        };
      });
      setPositions(next);
    }

    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [hasOverlay]);

  const maxError = errorCounts ? Math.max(1, ...Object.values(errorCounts)) : 1;
  const maxConfusion = confusions && confusions.length > 0
    ? Math.max(...confusions.map((c) => c.count))
    : 1;

  return (
    <div class="kb" ref={containerRef} aria-hidden="true">
      {ROWS.map((row, ri) => (
        <div key={ri} class="kb-row">
          {row.map((k, ki) => {
            const isExpected = matchesKey(k, expectedKey);
            const isPressed = matchesKey(k, pressedKey);
            return (
              <div
                key={ki}
                class="kb-key"
                data-heat-char={baseChar(k) ?? undefined}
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
      {hasOverlay && (
        <svg class="kb-heat-overlay" aria-hidden="true">
          <defs>
            <marker
              id="kb-arrow-head"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" class="kb-arrow-tip" />
            </marker>
          </defs>
          {confusions?.map((c, i) => {
            const from = positions[c.expected];
            const to = positions[c.actual];
            if (!from || !to) return null;
            const mx = (from.x + to.x) / 2;
            const my = (from.y + to.y) / 2 - 28;
            const strength = c.count / maxConfusion;
            return (
              <path
                key={i}
                d={`M ${from.x} ${from.y} Q ${mx} ${my} ${to.x} ${to.y}`}
                class="kb-confusion-arc"
                style={`opacity: ${0.35 + strength * 0.5}; stroke-width: ${1 + strength * 2.5}`}
                marker-end="url(#kb-arrow-head)"
              />
            );
          })}
          {errorCounts && Object.entries(errorCounts).map(([ch, count]) => {
            const p = positions[ch];
            if (!p) return null;
            const strength = count / maxError;
            const r = 10 + strength * 20;
            return (
              <circle
                key={ch}
                cx={p.x}
                cy={p.y}
                r={r}
                class="kb-heat-dot"
                style={`opacity: ${0.25 + strength * 0.45}`}
              />
            );
          })}
        </svg>
      )}
    </div>
  );
}
