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

  it("wrong keystroke: stuck at same position, data-stuck set", () => {
    const { container } = render(<TypingArea text="ab" onComplete={() => {}} />);
    fireEvent.keyDown(window, { key: "x" });
    const span = charSpans(container)[0];
    // cursor doesn't advance — char stays current and still pending
    expect(span.dataset.current).toBe("true");
    expect(span.dataset.status).toBe("pending");
    expect(span.dataset.stuck).toBe("true");
  });

  it("Backspace while stuck clears stuck state without moving cursor", () => {
    const { container } = render(<TypingArea text="ab" onComplete={() => {}} />);
    fireEvent.keyDown(window, { key: "x" });
    fireEvent.keyDown(window, { key: "Backspace" });
    const spans = charSpans(container);
    expect(spans[0].dataset.stuck).not.toBe("true");
    expect(spans[0].dataset.current).toBe("true");
  });

  it("correct key while stuck advances normally", () => {
    const { container } = render(<TypingArea text="ab" onComplete={() => {}} />);
    fireEvent.keyDown(window, { key: "x" }); // stuck
    fireEvent.keyDown(window, { key: "a" }); // correct → advance
    const spans = charSpans(container);
    expect(spans[0].dataset.status).toBe("correct");
    expect(spans[1].dataset.current).toBe("true");
  });

  it("Enter key advances a \\n character in multi-line text", () => {
    const { container } = render(
      <TypingArea text={"a\nb"} onComplete={() => {}} />,
    );
    fireEvent.keyDown(window, { key: "a" });
    fireEvent.keyDown(window, { key: "Enter" }); // mapped to \n
    const spans = charSpans(container);
    expect(spans[0].dataset.status).toBe("correct");
    expect(spans[1].dataset.status).toBe("correct");
    expect(spans[2].dataset.current).toBe("true");
  });

  it("Enter on wrong char (not \\n) triggers stuck", () => {
    // text starts with 'a', pressing Enter should get stuck
    const { container } = render(<TypingArea text="ab" onComplete={() => {}} />);
    fireEvent.keyDown(window, { key: "Enter" });
    const span = charSpans(container)[0];
    expect(span.dataset.stuck).toBe("true");
    expect(span.dataset.current).toBe("true");
  });

  it("ghost-key span rendered inside stuck char", () => {
    const { container } = render(<TypingArea text="ab" onComplete={() => {}} />);
    fireEvent.keyDown(window, { key: "x" });
    const stuck = charSpans(container)[0];
    const ghost = stuck.querySelector(".ghost-key");
    expect(ghost).not.toBeNull();
    expect(ghost!.textContent).toBe("x");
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
