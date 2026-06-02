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
    // Verses contain literal \n — engine treats it as any other char.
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
  });

  it("Backspace while stuck clears stuckKey without moving cursor", () => {
    let s = applyKeystroke(createState("ab"), "x", 1000);
    s = applyKeystroke(s, "Backspace", 1100);
    expect(s.stuckKey).toBeNull();
    expect(s.cursor).toBe(0);
    expect(s.entries[0]).toBe("pending");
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
    s = applyKeystroke(s, "a", 500);                   // unstick + advance (1 keystroke)
    s = applyKeystroke(s, "b", 1000);                  // advance (2 keystrokes)
    const stats = computeStats(s, 1000);
    expect(stats.errors).toBe(1);
    // accuracy = 2 correct / (2 correct + 1 error) = 66.67%
    expect(stats.accuracy).toBeCloseTo(66.67, 1);
  });
});
