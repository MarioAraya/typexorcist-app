// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { render, fireEvent } from "@testing-library/preact";
import { TypingArea } from "./TypingArea";

function charSpans(container: Element): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>("[data-char]"),
  );
}

describe("TypingArea", () => {
  it("renders one span per character, all pending initially", () => {
    const { container } = render(<TypingArea text="ab" onComplete={() => {}} />);
    const spans = charSpans(container);
    expect(spans).toHaveLength(2);
    expect(spans.every((s) => s.dataset.status === "pending")).toBe(true);
  });

  it("marks a correct keystroke and advances the caret", () => {
    const { container } = render(<TypingArea text="ab" onComplete={() => {}} />);
    fireEvent.keyDown(window, { key: "a" });
    const spans = charSpans(container);
    expect(spans[0].dataset.status).toBe("correct");
    expect(spans[1].dataset.current).toBe("true");
  });

  it("marks a wrong keystroke incorrect", () => {
    const { container } = render(<TypingArea text="ab" onComplete={() => {}} />);
    fireEvent.keyDown(window, { key: "x" });
    expect(charSpans(container)[0].dataset.status).toBe("incorrect");
  });

  it("Backspace reverts the previous char to pending", () => {
    const { container } = render(<TypingArea text="ab" onComplete={() => {}} />);
    fireEvent.keyDown(window, { key: "x" });
    fireEvent.keyDown(window, { key: "Backspace" });
    const spans = charSpans(container);
    expect(spans[0].dataset.status).toBe("pending");
    expect(spans[0].dataset.current).toBe("true");
  });

  it("calls onComplete with final state when the last char is typed", () => {
    const onComplete = vi.fn();
    render(<TypingArea text="ab" onComplete={onComplete} />);
    fireEvent.keyDown(window, { key: "a" });
    fireEvent.keyDown(window, { key: "b" });
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0].cursor).toBe(2);
    expect(onComplete.mock.calls[0][0].completedAt).not.toBeNull();
  });
});
