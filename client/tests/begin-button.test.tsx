import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { BeginButton } from "@/components/BeginButton";

vi.mock("@/audio/interaction", () => ({ playFocusSound: vi.fn(), playHoverSound: vi.fn() }));

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const pressEnter = () => act(() => {
  document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
});

it("presses on Enter, except while another control holds focus or a card is open over it", () => {
  const onClick = vi.fn();
  act(() => root.render(
    <>
      <BeginButton onClick={onClick}>Continue</BeginButton>
      <button className="other">Other</button>
    </>,
  ));
  pressEnter();
  expect(onClick).toHaveBeenCalledTimes(1);

  const other = container.querySelector<HTMLButtonElement>(".other")!;
  other.focus();
  pressEnter();
  expect(onClick).toHaveBeenCalledTimes(1);
  other.blur();

  const card = document.createElement("div");
  card.setAttribute("aria-modal", "true");
  document.body.append(card);
  pressEnter();
  expect(onClick).toHaveBeenCalledTimes(1);
  card.remove();

  pressEnter();
  expect(onClick).toHaveBeenCalledTimes(2);
});
