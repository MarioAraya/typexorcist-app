// @vitest-environment happy-dom
import { describe, expect, it, vi } from "vitest";
import { render, fireEvent } from "@testing-library/preact";
import { TypingArea } from "./TypingArea";

function charSpans(container: Element): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>("[data-char]"),
  );
}

function getHiddenInput(container: Element): HTMLInputElement {
  return container.querySelector<HTMLInputElement>('input[type="text"]')!;
}

/** Simulate typing a character through the hidden input's input event. */
function typeChar(input: HTMLInputElement, char: string) {
  fireEvent(input, new InputEvent("input", {
    bubbles: true,
    inputType: "insertText",
    data: char,
  }));
}

/** Simulate Backspace through the hidden input's input event. */
function typeBackspace(input: HTMLInputElement) {
  fireEvent(input, new InputEvent("input", {
    bubbles: true,
    inputType: "deleteContentBackward",
    data: null,
  }));
}

/** Simulate Enter through keydown on the hidden input. */
function typeEnter(input: HTMLInputElement) {
  fireEvent.keyDown(input, { key: "Enter" });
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
    typeChar(getHiddenInput(container), "a");
    const spans = charSpans(container);
    expect(spans[0].dataset.status).toBe("correct");
    expect(spans[1].dataset.current).toBe("true");
  });

  it("wrong keystroke: stuck at same position, data-stuck set", () => {
    const { container } = render(<TypingArea text="ab" onComplete={() => {}} />);
    typeChar(getHiddenInput(container), "x");
    const span = charSpans(container)[0];
    expect(span.dataset.current).toBe("true");
    expect(span.dataset.status).toBe("pending");
    expect(span.dataset.stuck).toBe("true");
  });

  it("Backspace while stuck clears stuck state without moving cursor", () => {
    const { container } = render(<TypingArea text="ab" onComplete={() => {}} />);
    const input = getHiddenInput(container);
    typeChar(input, "x");
    typeBackspace(input);
    const spans = charSpans(container);
    expect(spans[0].dataset.stuck).not.toBe("true");
    expect(spans[0].dataset.current).toBe("true");
  });

  it("correct key while stuck advances normally", () => {
    const { container } = render(<TypingArea text="ab" onComplete={() => {}} />);
    const input = getHiddenInput(container);
    typeChar(input, "x"); // stuck
    typeChar(input, "a"); // correct → advance
    const spans = charSpans(container);
    expect(spans[0].dataset.status).toBe("correct");
    expect(spans[1].dataset.current).toBe("true");
  });

  it("Enter key advances a \\n character in multi-line text", () => {
    const { container } = render(
      <TypingArea text={"a\nb"} onComplete={() => {}} />,
    );
    const input = getHiddenInput(container);
    typeChar(input, "a");
    typeEnter(input);
    const spans = charSpans(container);
    expect(spans[0].dataset.status).toBe("correct");
    expect(spans[1].dataset.status).toBe("correct");
    expect(spans[2].dataset.current).toBe("true");
  });

  it("Enter on wrong char (not \\n) triggers stuck", () => {
    const { container } = render(<TypingArea text="ab" onComplete={() => {}} />);
    typeEnter(getHiddenInput(container));
    const span = charSpans(container)[0];
    expect(span.dataset.stuck).toBe("true");
    expect(span.dataset.current).toBe("true");
  });

  it("ghost-key span rendered inside stuck char", () => {
    const { container } = render(<TypingArea text="ab" onComplete={() => {}} />);
    typeChar(getHiddenInput(container), "x");
    const stuck = charSpans(container)[0];
    const ghost = stuck.querySelector(".ghost-key");
    expect(ghost).not.toBeNull();
    expect(ghost!.textContent).toBe("x");
  });

  it("calls onComplete with final state when the last char is typed", () => {
    const onComplete = vi.fn();
    const { container } = render(<TypingArea text="ab" onComplete={onComplete} />);
    const input = getHiddenInput(container);
    typeChar(input, "a");
    typeChar(input, "b");
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0].cursor).toBe(2);
    expect(onComplete.mock.calls[0][0].completedAt).not.toBeNull();
  });
});
