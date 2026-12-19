/**
 * Pure IDE-style editing helpers for the custom-texts textarea.
 * No DOM access — the component maps keystrokes to these and applies the result.
 */

export interface EditResult {
  text: string;
  selStart: number;
  selEnd: number;
}

const WORD_CHAR = /[\p{L}\p{N}_]/u;

/**
 * Cmd+D. With an empty selection, selects the word under the cursor.
 * With a selection, jumps to the next occurrence of the selected text
 * (wrapping to the start). Returns null when there's nothing to do.
 */
export function selectNextOccurrence(
  text: string,
  selStart: number,
  selEnd: number,
): { selStart: number; selEnd: number } | null {
  if (selStart === selEnd) {
    let start = selStart;
    let end = selEnd;
    while (start > 0 && WORD_CHAR.test(text[start - 1])) start--;
    while (end < text.length && WORD_CHAR.test(text[end])) end++;
    return start === end ? null : { selStart: start, selEnd: end };
  }

  const needle = text.slice(selStart, selEnd);
  let idx = text.indexOf(needle, selEnd);
  if (idx === -1) idx = text.indexOf(needle);
  if (idx === -1 || idx === selStart) return null;
  return { selStart: idx, selEnd: idx + needle.length };
}

interface Block {
  start: number;
  end: number;
}

/** Content ranges of blank-line-separated blocks, trimmed of surrounding whitespace. */
function findBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  const pushSegment = (segStart: number, segEnd: number) => {
    let s = segStart;
    let e = segEnd;
    while (s < e && /\s/.test(text[s])) s++;
    while (e > s && /\s/.test(text[e - 1])) e--;
    if (e > s) blocks.push({ start: s, end: e });
  };

  let segStart = 0;
  for (const m of text.matchAll(/\n\s*\n/g)) {
    pushSegment(segStart, m.index!);
    segStart = m.index! + m[0].length;
  }
  pushSegment(segStart, text.length);
  return blocks;
}

/**
 * Cmd+Shift+↑/↓. Moves the block(s) touched by the selection one block up or
 * down, swapping with the neighbor. Blocks are always rejoined with exactly one
 * blank line. The selection travels with the moved block(s).
 * Returns null at the edges or when there are fewer than two blocks.
 */
export function moveBlock(
  text: string,
  selStart: number,
  selEnd: number,
  direction: "up" | "down",
): EditResult | null {
  const blocks = findBlocks(text);
  if (blocks.length < 2) return null;

  let first = blocks.findIndex((b) => b.end >= selStart);
  if (first === -1) first = blocks.length - 1;
  let last = first;
  for (let k = blocks.length - 1; k >= 0; k--) {
    if (blocks[k].start <= selEnd) {
      last = k;
      break;
    }
  }
  if (last < first) last = first;

  if (direction === "up" && first === 0) return null;
  if (direction === "down" && last === blocks.length - 1) return null;

  const contents = blocks.map((b) => text.slice(b.start, b.end));
  const moved = contents.slice(first, last + 1);
  let reordered: string[];
  let newFirst: number;
  if (direction === "up") {
    reordered = [
      ...contents.slice(0, first - 1),
      ...moved,
      contents[first - 1],
      ...contents.slice(last + 1),
    ];
    newFirst = first - 1;
  } else {
    reordered = [
      ...contents.slice(0, first),
      contents[last + 1],
      ...moved,
      ...contents.slice(last + 2),
    ];
    newFirst = first + 1;
  }

  const SEP = "\n\n";
  const prefix = text.slice(0, blocks[0].start);
  const suffix = text.slice(blocks[blocks.length - 1].end);
  const body = reordered.join(SEP);

  let newBlockStart = prefix.length;
  for (let k = 0; k < newFirst; k++) newBlockStart += reordered[k].length + SEP.length;

  // Selection offsets relative to the moved group, rebased onto the new layout
  // (the group itself is rejoined with SEP, so internal separators may shrink).
  const movedJoined = moved.join(SEP);
  const groupOffset = (pos: number): number => {
    let acc = 0;
    for (let k = first; k <= last; k++) {
      const b = blocks[k];
      const len = b.end - b.start;
      if (pos <= b.end || k === last) {
        return acc + Math.min(Math.max(pos - b.start, 0), len);
      }
      acc += len + SEP.length;
    }
    return acc;
  };
  const startOff = Math.min(groupOffset(selStart), movedJoined.length);
  const endOff = Math.min(groupOffset(selEnd), movedJoined.length);

  return {
    text: prefix + body + suffix,
    selStart: newBlockStart + startOff,
    selEnd: newBlockStart + endOff,
  };
}
