import { describe, expect, it } from "vitest";
import { mergeBoxes, mergeById, mergeKey, mergeProgress } from "./sync-merge";

const p = (wpm: number, accuracy: number, errors: number, timeSeconds: number, completedAt = 1) => ({
  wpm,
  accuracy,
  errors,
  timeSeconds,
  completedAt,
});

describe("sync merge", () => {
  it("progress: union of ids, each metric keeps its best", () => {
    const merged = mergeProgress({ a: p(60, 95, 3, 20, 1), b: p(50, 90, 5, 30) }, { a: p(70, 92, 4, 18, 9), c: p(40, 99, 0, 25) });
    expect(merged.a).toEqual(p(70, 95, 3, 18, 9));
    expect(Object.keys(merged).sort()).toEqual(["a", "b", "c"]);
  });

  it("entries: remote order first, local-only appended, remote wins on same id", () => {
    const out = mergeById([{ id: "1", t: "r1" }, { id: "2", t: "r2" }], [{ id: "2", t: "l2" }, { id: "3", t: "l3" }]);
    expect(out).toEqual([{ id: "1", t: "r1" }, { id: "2", t: "r2" }, { id: "3", t: "l3" }]);
  });

  it("boxes: merges entries of shared boxes and keeps local-only boxes", () => {
    const out = mergeBoxes(
      [{ id: "b1", title: "R", entries: [{ id: "x" }] }],
      [{ id: "b1", title: "L", entries: [{ id: "x" }, { id: "y" }] }, { id: "b2", title: "Only local", entries: [] }],
    );
    expect(out).toEqual([
      { id: "b1", title: "R", entries: [{ id: "x" }, { id: "y" }] },
      { id: "b2", title: "Only local", entries: [] },
    ]);
  });

  it("mergeKey: favorites union, group-best max, missing side passes through", () => {
    expect(mergeKey("textorcist:favorites", ["a", "b"], ["b", "c"])).toEqual(["a", "b", "c"]);
    expect(mergeKey("textorcist:group-best", { dev: 50, chileno: 70 }, { dev: 60 })).toEqual({ dev: 60, chileno: 70 });
    expect(mergeKey("textorcist:boxes", undefined, [{ id: "b" }])).toEqual([{ id: "b" }]);
    expect(mergeKey("textorcist:last-entry", "remote", "local")).toBe("remote");
  });
});
