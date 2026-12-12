import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { TermText } from "@/components/TermText";
import { VALENCE_COLOR } from "@/svg/palette";

/** A colour as the DOM reports it back. */
const css = (color: string) => Object.assign(document.createElement("span").style, { color }).color;

it("colours the forms of damage and heal by their action, and keeps Health gold", () => {
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(<TermText text="Their Mars intends to damage you, and the healer heals your Health." />);
  const terms = [...container.querySelectorAll<HTMLElement>(".term")].map((term) => [term.textContent, term.style.color]);
  expect(terms).toEqual([
    ["damage", css(VALENCE_COLOR.Affliction)],
    ["heals", css(VALENCE_COLOR.Testimony)],
    ["Health", ""],
  ]);
});
