import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Amount, TermText } from "@/components/TermText";
import { ELEMENT_COLOR, HEALTH_COLOR, LIGHT_COLOR, PLANET_PRIMARY, VALENCE_COLOR } from "@/svg/palette";

/** A colour as the DOM reports it back. */
const css = (color: string) => Object.assign(document.createElement("span").style, { color }).color;

it("uses chart colours on planets and element colours on stat names and glyphs", () => {
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(<TermText text="Sun +12 Healing and Fortune · Venus +12 Damage and Stamina" />);
  expect([...container.querySelectorAll<HTMLElement>("span[style]")].map((span) => [span.textContent, span.style.color])).toEqual([
    ["Sun", css(PLANET_PRIMARY.Sun)],
    ["Healing", css(ELEMENT_COLOR.Water)],
    ["Fortune", css(ELEMENT_COLOR.Air)],
    ["Venus", css(PLANET_PRIMARY.Venus)],
    ["Damage", css(ELEMENT_COLOR.Fire)],
    ["Stamina", css(ELEMENT_COLOR.Earth)],
  ]);
  for (const label of container.querySelectorAll<HTMLElement>(".stat-label")) {
    expect(label.style.color).toBe(css(label.querySelector("svg")!.getAttribute("stroke")!));
  }
});

it("matches each signed amount to its unit regardless of direction", () => {
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(<>
    <Amount unit="health" value={-12} />
    <Amount unit="affliction" value={24} />
    <Amount unit="light" value={-72} />
  </>);
  expect([...container.querySelectorAll<HTMLElement>(".amount")].map(el => [el.textContent, el.style.color])).toEqual([
    ["−12 Health", css(HEALTH_COLOR)],
    ["+24 Damage", css(ELEMENT_COLOR.Fire)],
    ["−72 Light", css(LIGHT_COLOR)],
  ]);
});

it("colours action verbs, Health and Light while leaving aspects in the text colour", () => {
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(<TermText text="Aspects carry damage. The healer heals your Health for Light." />);
  const terms = [...container.querySelectorAll<HTMLElement>(".term")].map((term) => [term.textContent, term.style.color]);
  expect(terms).toEqual([
    ["damage", css(VALENCE_COLOR.Affliction)],
    ["heals", css(VALENCE_COLOR.Testimony)],
    ["Light", css(LIGHT_COLOR)],
  ]);
  expect(container.querySelector(".stat-label")?.textContent).toBe("Health");
  expect(container.querySelector<HTMLElement>(".stat-label")?.style.color).toBe(css(HEALTH_COLOR));
  expect(container.querySelector(".stat-label svg")?.getAttribute("stroke")).toBe(HEALTH_COLOR);
});

it("includes the quantity in the Light glow in prose", () => {
  const container = document.createElement("div");
  container.innerHTML = renderToStaticMarkup(<TermText text="Restore 12 Health for 24 Light." />);
  expect(container.querySelector(".light-text")?.textContent).toBe("24 Light");
});
