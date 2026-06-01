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
  });
});

describe("applyKeystroke", () => {
  it("marks a correct char, advances cursor, starts the timer", () => {
    const s = applyKeystroke(createState("ab"), "a", 1000);
    expect(s.entries[0]).toBe("correct");
    expect(s.cursor).toBe(1);
    expect(s.keystrokes).toBe(1);
    expect(s.errorCount).toBe(0);
    expect(s.startedAt).toBe(1000);
  });

  it("marks a wrong char incorrect and counts the error but still advances", () => {
    const s = applyKeystroke(createState("ab"), "x", 1000);
    expect(s.entries[0]).toBe("incorrect");
    expect(s.cursor).toBe(1);
    expect(s.keystrokes).toBe(1);
    expect(s.errorCount).toBe(1);
  });

  it("Backspace steps cursor back and resets the entry without changing counts", () => {
    let s = applyKeystroke(createState("ab"), "x", 1000); // wrong
    s = applyKeystroke(s, "Backspace", 1100);
    expect(s.cursor).toBe(0);
    expect(s.entries[0]).toBe("pending");
    expect(s.keystrokes).toBe(1); // unchanged
    expect(s.errorCount).toBe(1); // historical errors persist
  });

  it("Backspace at cursor 0 is a no-op", () => {
    const s = applyKeystroke(createState("ab"), "Backspace", 1000);
    expect(s.cursor).toBe(0);
    expect(s.startedAt).toBeNull();
  });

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
    s = applyKeystroke(s, "b", 60000); // 2 correct chars over 60s
    const stats = computeStats(s, 60000);
    expect(stats.errors).toBe(0);
    expect(stats.accuracy).toBe(100);
    expect(stats.elapsedSeconds).toBe(60);
    expect(stats.wpm).toBeCloseTo(2 / 5, 5); // 2 chars / 5 / 1min
  });

  it("reflects errors in accuracy", () => {
    let s = applyKeystroke(createState("ab"), "x", 0); // wrong
    s = applyKeystroke(s, "b", 1000); // right
    const stats = computeStats(s, 1000);
    expect(stats.errors).toBe(1);
    expect(stats.accuracy).toBe(50); // 1 correct of 2 keystrokes
  });
});
