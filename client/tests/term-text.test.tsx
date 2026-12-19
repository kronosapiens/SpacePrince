import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { TermText } from "@/components/TermText";
import { PLANET_PRIMARY, VALENCE_COLOR } from "@/svg/palette";

/** A colour as the DOM reports it back. */
const css = (color: string) => Object.assign(document.createElement("span").style, { color }).color;

it("uses chart colours for planet names alongside their gains", () => {
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(<TermText text="Sun +12 Healing · Venus +12 Damage" />);
  expect([...container.querySelectorAll("span")].map((span) => [span.textContent, span.style.color])).toEqual([
    ["Sun", css(PLANET_PRIMARY.Sun)],
    ["Healing", css(VALENCE_COLOR.Testimony)],
    ["Venus", css(PLANET_PRIMARY.Venus)],
    ["Damage", css(VALENCE_COLOR.Affliction)],
  ]);
});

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
