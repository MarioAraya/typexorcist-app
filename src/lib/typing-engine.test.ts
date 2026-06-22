import { describe, expect, it } from "vitest";
import {
  applyKeystroke,
  computeAccuracy,
  computeStats,
  computeWpm,
  createState,
} from "./typing-engine";

describe("createState", () => {
  it("initializes cursor at 0 with all chars pending", () => {
    const s = createState("ab");
    expect(s.cursor).toBe(0);
    expect(s.entries).toEqual(["pending", "pending"]);
    expect(s.errorCount).toBe(0);
    expect(s.keystrokes).toBe(0);
    expect(s.startedAt).toBeNull();
    expect(s.completedAt).toBeNull();
    expect(s.stuckKey).toBeNull();
    expect(s.lookahead).toEqual([]);
  });
});

describe("applyKeystroke — correct char", () => {
  it("marks correct, advances cursor, starts timer", () => {
    const s = applyKeystroke(createState("ab"), "a", 1000);
    expect(s.entries[0]).toBe("correct");
    expect(s.cursor).toBe(1);
    expect(s.keystrokes).toBe(1);
    expect(s.errorCount).toBe(0);
    expect(s.startedAt).toBe(1000);
    expect(s.stuckKey).toBeNull();
  });

  it("newline char in multi-line text advances normally", () => {
    let s = applyKeystroke(createState("a\nb"), "a", 1000);
    s = applyKeystroke(s, "\n", 1100);
    expect(s.entries[1]).toBe("correct");
    expect(s.cursor).toBe(2);
    expect(s.stuckKey).toBeNull();
  });

  it("wrong key on newline char triggers stuck", () => {
    let s = applyKeystroke(createState("a\nb"), "a", 1000);
    s = applyKeystroke(s, "x", 1100); // wrong — expected \n
    expect(s.stuckKey).toBe("x");
    expect(s.cursor).toBe(1); // didn't advance
  });
});

describe("applyKeystroke — stuck mode (wrong key)", () => {
  it("wrong key: sets stuckKey, doesn't advance cursor, counts 1 error", () => {
    const s = applyKeystroke(createState("ab"), "x", 1000);
    expect(s.stuckKey).toBe("x");
    expect(s.cursor).toBe(0);
    expect(s.entries[0]).toBe("pending");
    expect(s.errorCount).toBe(1);
    expect(s.keystrokes).toBe(0);
  });

  it("second wrong key updates ghost but no new error", () => {
    let s = applyKeystroke(createState("ab"), "x", 1000);
    s = applyKeystroke(s, "z", 1100);
    expect(s.stuckKey).toBe("z");
    expect(s.cursor).toBe(0);
    expect(s.errorCount).toBe(1); // still 1, not 2
  });

  it("correct key while stuck advances and clears stuckKey", () => {
    let s = applyKeystroke(createState("ab"), "x", 1000);
    s = applyKeystroke(s, "a", 1200);
    expect(s.stuckKey).toBeNull();
    expect(s.cursor).toBe(1);
    expect(s.entries[0]).toBe("correct");
    expect(s.keystrokes).toBe(1);
    expect(s.lookahead).toEqual([]);
  });

  it("Backspace while stuck clears stuckKey and lookahead without moving cursor", () => {
    let s = applyKeystroke(createState("abcd"), "x", 1000);
    s = applyKeystroke(s, "b", 1100); // build lookahead
    s = applyKeystroke(s, "Backspace", 1200);
    expect(s.stuckKey).toBeNull();
    expect(s.cursor).toBe(0);
    expect(s.entries[0]).toBe("pending");
    expect(s.lookahead).toEqual([]);
  });
});

describe("applyKeystroke — Backspace", () => {
  it("steps cursor back and resets entry", () => {
    let s = applyKeystroke(createState("ab"), "a", 1000);
    s = applyKeystroke(s, "Backspace", 1100);
    expect(s.cursor).toBe(0);
    expect(s.entries[0]).toBe("pending");
    expect(s.keystrokes).toBe(1); // unchanged — advance already counted
  });

  it("Backspace at cursor 0 is a no-op", () => {
    const s = applyKeystroke(createState("ab"), "Backspace", 1000);
    expect(s.cursor).toBe(0);
    expect(s.startedAt).toBeNull();
  });
});

describe("applyKeystroke — completion", () => {
  it("sets completedAt when the last char is typed", () => {
    let s = applyKeystroke(createState("ab"), "a", 1000);
    s = applyKeystroke(s, "b", 2000);
    expect(s.cursor).toBe(2);
    expect(s.completedAt).toBe(2000);
  });

  it("ignores keystrokes after completion", () => {
    let s = applyKeystroke(createState("a"), "a", 1000);
    const after = applyKeystroke(s, "b", 5000);
    expect(after).toEqual(s);
  });
});

describe("applyKeystroke — soft-error lookahead", () => {
  it("builds lookahead when stuck and next chars match", () => {
    let s = applyKeystroke(createState("abcd"), "x", 1000); // stuck at 0
    s = applyKeystroke(s, "b", 1100); // matches pos 1
    expect(s.stuckKey).not.toBeNull(); // still stuck
    expect(s.lookahead).toEqual(["b"]);
    expect(s.cursor).toBe(0);
  });

  it("wrong lookahead char resets the buffer", () => {
    let s = applyKeystroke(createState("abcd"), "x", 1000);
    s = applyKeystroke(s, "b", 1100); // lookahead: ['b']
    s = applyKeystroke(s, "z", 1200); // wrong — not 'c'
    expect(s.lookahead).toEqual([]);
    expect(s.cursor).toBe(0);
    expect(s.stuckKey).toBe("z");
  });

  it("3 correct lookahead chars trigger soft-error autocorrect", () => {
    // "abcde", stuck at 0 (expected 'a'), types b c d for positions 1, 2, 3
    let s = applyKeystroke(createState("abcde"), "x", 1000);
    s = applyKeystroke(s, "b", 1100);
    s = applyKeystroke(s, "c", 1200);
    s = applyKeystroke(s, "d", 1300);
    expect(s.stuckKey).toBeNull();
    expect(s.cursor).toBe(4);
    expect(s.entries[0]).toBe("soft-error");
    expect(s.entries[1]).toBe("correct");
    expect(s.entries[2]).toBe("correct");
    expect(s.entries[3]).toBe("correct");
    expect(s.entries[4]).toBe("pending");
    expect(s.keystrokes).toBe(3); // only the 3 lookahead chars
    expect(s.errorCount).toBe(1); // original error still counted
    expect(s.lookahead).toEqual([]);
  });

  it("autocorrect on last 4 chars completes the text", () => {
    // "abcd" (length 4), stuck at 0, lookahead b c d → cursor reaches 4
    let s = applyKeystroke(createState("abcd"), "x", 1000);
    s = applyKeystroke(s, "b", 1100);
    s = applyKeystroke(s, "c", 1200);
    s = applyKeystroke(s, "d", 1300);
    expect(s.cursor).toBe(4);
    expect(s.completedAt).toBe(1300);
  });

  it("not enough chars ahead — no autocorrect on short text", () => {
    // "ab" (2 chars), stuck at 0, can only build lookahead of 1 max
    let s = applyKeystroke(createState("ab"), "x", 1000);
    s = applyKeystroke(s, "b", 1100); // matches pos 1, lookahead = ['b']
    // next expected pos would be 2, which doesn't exist → can't add more
    s = applyKeystroke(s, "b", 1200); // falls to wrong-key branch
    expect(s.cursor).toBe(0);
    expect(s.stuckKey).not.toBeNull();
  });
});

describe("computeWpm", () => {
  it("uses correctChars / 5 / minutes", () => {
    expect(computeWpm(5, 60000)).toBe(1);
    expect(computeWpm(10, 30000)).toBe(4);
  });

  it("returns 0 for non-positive elapsed", () => {
    expect(computeWpm(50, 0)).toBe(0);
  });
});

describe("computeAccuracy", () => {
  it("is correct / total * 100", () => {
    expect(computeAccuracy(9, 10)).toBe(90);
  });

  it("is 100 when nothing has been typed", () => {
    expect(computeAccuracy(0, 0)).toBe(100);
  });
});

describe("computeStats", () => {
  it("derives wpm, accuracy, elapsed and errors from state", () => {
    let s = applyKeystroke(createState("ab"), "a", 0);
    s = applyKeystroke(s, "b", 60000);
    const stats = computeStats(s, 60000);
    expect(stats.errors).toBe(0);
    expect(stats.accuracy).toBe(100);
    expect(stats.elapsedSeconds).toBe(60);
    expect(stats.wpm).toBeCloseTo(2 / 5, 5);
  });

  it("reflects errors in accuracy (1 error on 2 advances = 67%)", () => {
    let s = applyKeystroke(createState("ab"), "x", 0); // stuck (1 error)
    s = applyKeystroke(s, "a", 500);                   // unstick + advance
    s = applyKeystroke(s, "b", 1000);                  // advance
    const stats = computeStats(s, 1000);
    expect(stats.errors).toBe(1);
    expect(stats.accuracy).toBeCloseTo(66.67, 1);
  });

  it("soft-error positions count toward wpm correctChars", () => {
    // stuck at 0, autocorrect via b c d → entries[0..3] = soft-error + correct*3
    let s = applyKeystroke(createState("abcde"), "x", 0);
    s = applyKeystroke(s, "b", 1000);
    s = applyKeystroke(s, "c", 2000);
    s = applyKeystroke(s, "d", 3000);
    const stats = computeStats(s, 3000);
    // correctChars = 4 (1 soft-error + 3 correct)
    expect(stats.wpm).toBeCloseTo(4 / 5 / (3000 / 60000));
  });
});
