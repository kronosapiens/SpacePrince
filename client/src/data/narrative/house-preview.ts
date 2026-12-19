import { HOUSE_OFFERS } from "@/data/house-offers";
import { getScenario } from "@/data/narrative-scenarios";
import type { NarrativeScenario } from "@/game/narrative";

function scene(id: string, lines: NarrativeScenario["lines"]): NarrativeScenario {
  const opening = getScenario(id);
  return { ...opening, lines, options: HOUSE_OFFERS[opening.house - 1]! };
}

/** The twelve scenes a Prince with Gemini rising meets. */
export const HOUSE_PREVIEW_SCENES: NarrativeScenario[] = [
  scene("house-01-gemini", {
    first: "Ask her to teach you how to fall.",
    second: "Learn how she loosens a stiff shoulder.",
    third: "Try to break free of her grip.",
  }),
  scene("house-02-cancer", {
    first: "Fry your share and eat it on the quay.",
    second: "Smoke the catch together for the winter.",
  }),
  scene("house-03-leo", {
    first: "Show his friend how to ask him back.",
    second: "Ask him to teach his friend that throw.",
  }),
  scene("house-04-virgo", {
    first: "Take your broth to bed and sleep till dusk.",
    second: "Share the bowl with the last hand in.",
  }),
  scene("house-05-libra", {
    first: "Link arms and hum the count for him.",
    second: "Stamp out a new step for the pair of you.",
    third: "Sing his apologies to the beat.",
  }),
  scene("house-06-scorpio", {
    first: "Pry the grate loose.",
    second: "Climb down and dig out the blockage.",
    third: "Clear the drain all the way to the river.",
  }),
  scene("house-07-sagittarius", {
    first: "Take the weight of the door and wave him in.",
    second: "Brace the door together.",
  }),
  scene("house-08-capricorn", {
    first: "Leave his lamp burning and light your own.",
    second: "Carry his lamp down with the next shift.",
  }),
  scene("house-09-aquarius", {
    first: "Dip under once and climb out.",
    second: "Stay in until the old men call you out.",
  }),
  scene("house-10-pisces", {
    first: "Take the night watch at the door.",
    second: "Offer to tend the sick who come.",
    third: "Lift the door off its hinges.",
  }),
  scene("house-11-aries", {
    first: "Ask for a second helping.",
    second: "Ask for a bowl to take to a sick friend.",
    third: "Ask for a turn at the plough after supper.",
  }),
  scene("house-12-taurus", {
    first: "Take the second bowl and stay till dark.",
    second: "Set a full bowl aside for an absent friend.",
  }),
];
