import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { TermText } from "@/components/TermText";
import { ELEMENT_COLOR, PLANET_PRIMARY, VALENCE_COLOR } from "@/svg/palette";

/** A colour as the DOM reports it back. */
const css = (color: string) => Object.assign(document.createElement("span").style, { color }).color;

it("uses chart colours on planets and element colours on the glyph beside each stat", () => {
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(<TermText text="Sun +12 Healing and Fortune · Venus +12 Damage and Stature" />);
  expect([...container.querySelectorAll<HTMLElement>("span[style]")].map((span) => [span.textContent, span.style.color])).toEqual([
    ["Sun", css(PLANET_PRIMARY.Sun)],
    ["Venus", css(PLANET_PRIMARY.Venus)],
  ]);
  expect([...container.querySelectorAll("svg")].map((mark) => [
    mark.parentElement?.textContent, mark.getAttribute("stroke"),
  ])).toEqual([
    ["Healing", ELEMENT_COLOR.Water],
    ["Fortune", ELEMENT_COLOR.Air],
    ["Damage", ELEMENT_COLOR.Fire],
    ["Stature", ELEMENT_COLOR.Earth],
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
