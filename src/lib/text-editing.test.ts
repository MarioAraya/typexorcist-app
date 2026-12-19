import { describe, expect, it } from "vitest";
import { moveBlock, selectNextOccurrence } from "./text-editing";

describe("selectNextOccurrence", () => {
  const text = "el sapo y otro sapo y más sapo";

  it("selects the word under the cursor when selection is empty", () => {
    expect(selectNextOccurrence(text, 4, 4)).toEqual({ selStart: 3, selEnd: 7 });
  });

  it("handles accented words", () => {
    expect(selectNextOccurrence(text, 23, 23)).toEqual({ selStart: 22, selEnd: 25 });
  });

  it("returns null on whitespace with no adjacent word", () => {
    expect(selectNextOccurrence("a   b", 2, 2)).toBeNull();
  });

  it("jumps to the next occurrence", () => {
    expect(selectNextOccurrence(text, 3, 7)).toEqual({ selStart: 15, selEnd: 19 });
  });

  it("wraps around to the first occurrence", () => {
    expect(selectNextOccurrence(text, 26, 30)).toEqual({ selStart: 3, selEnd: 7 });
  });

  it("returns null when the selection is the only occurrence", () => {
    expect(selectNextOccurrence(text, 0, 2)).toBeNull();
  });
});

describe("moveBlock", () => {
  const text = "uno\nlinea\n\ndos\n\ntres";

  it("moves a block down and the cursor follows", () => {
    const r = moveBlock(text, 1, 1, "down")!;
    expect(r.text).toBe("dos\n\nuno\nlinea\n\ntres");
    expect(r.text.slice(r.selStart)).toMatch(/^no\nlinea/);
  });

  it("moves a block up", () => {
    const r = moveBlock(text, 18, 18, "up")!;
    expect(r.text).toBe("uno\nlinea\n\ntres\n\ndos");
    expect(r.text.slice(r.selStart, r.selStart + 4)).toBe("es\n\n");
    expect(r.selStart).toBe(r.selEnd);
  });

  it("returns null at the edges", () => {
    expect(moveBlock(text, 0, 0, "up")).toBeNull();
    expect(moveBlock(text, text.length, text.length, "down")).toBeNull();
  });

  it("returns null with a single block", () => {
    expect(moveBlock("solo\nuno", 0, 0, "down")).toBeNull();
  });

  it("normalizes separators to exactly one blank line", () => {
    const r = moveBlock("a\n\n\n\nb\n \nc", 0, 0, "down")!;
    expect(r.text).toBe("b\n\na\n\nc");
  });

  it("keeps a selection inside the moved block", () => {
    const r = moveBlock(text, 11, 14, "down")!;
    expect(r.text).toBe("uno\nlinea\n\ntres\n\ndos");
    expect(r.text.slice(r.selStart, r.selEnd)).toBe("dos");
  });

  it("moves several selected blocks together", () => {
    const r = moveBlock("a\n\nb\n\nc\n\nd", 3, 7, "down")!;
    expect(r.text).toBe("a\n\nd\n\nb\n\nc");
    expect(r.text.slice(r.selStart, r.selEnd)).toBe("b\n\nc");
  });

  it("preserves leading and trailing whitespace", () => {
    const r = moveBlock("\na\n\nb\n", 1, 1, "down")!;
    expect(r.text).toBe("\nb\n\na\n");
  });

  it("cursor on a blank separator line moves the next block", () => {
    const r = moveBlock("a\n\nb\n\nc", 2, 2, "up")!;
    expect(r.text).toBe("b\n\na\n\nc");
  });
});
