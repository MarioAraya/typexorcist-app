// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { isFavorite, loadFavorites, removeFavorite, reorderFavorite, reorderFavoriteTo, toggleFavorite } from "./favorites";

describe("favorites", () => {
  beforeEach(() => localStorage.clear());

  it("starts empty and tolerates garbage", () => {
    expect(loadFavorites()).toEqual([]);
    localStorage.setItem("textorcist:favorites", JSON.stringify({ nope: 1 }));
    expect(loadFavorites()).toEqual([]);
  });

  it("toggle adds then removes", () => {
    expect(toggleFavorite("a")).toEqual(["a"]);
    expect(isFavorite("a")).toBe(true);
    expect(toggleFavorite("b")).toEqual(["a", "b"]);
    expect(toggleFavorite("a")).toEqual(["b"]);
    expect(isFavorite("a")).toBe(false);
  });

  it("remove and reorder", () => {
    ["a", "b", "c"].forEach(toggleFavorite);
    expect(reorderFavorite("c", "up")).toEqual(["a", "c", "b"]);
    expect(reorderFavorite("a", "up")).toEqual(["a", "c", "b"]);
    expect(reorderFavoriteTo("b", "a")).toEqual(["b", "a", "c"]);
    expect(reorderFavoriteTo("b", null)).toEqual(["a", "c", "b"]);
    expect(removeFavorite("c")).toEqual(["a", "b"]);
  });
});
