import { expect, it } from "vitest";
import { HOUSE_DRAFTS } from "@/data/house-drafts";
import { drawResponses, eligibleResponses, offerSelections, responseWeights } from "@/data/house-drafts/draw";
import { narrativeContext } from "@/game/narrative";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { beginRun } from "@/game/run";
import type { PlanetName } from "@/game/types";
import { createStubPrince } from "./fixtures";

function visit(house: number, ...unlocked: PlanetName[]) {
  const draft = HOUSE_DRAFTS.find((d) => d.house === house)!;
  const ctx = narrativeContext(createStubPrince({ seed: 760 }), beginRun(42), house);
  ctx.unlocked = unlocked;
  const setHealth = (name: PlanetName, health: number) => {
    ctx.perPlanetState[name].tension = getEffectiveStatsFromPlacement(ctx.placements[name]).resolve - health;
  };
  const eligible = () => eligibleResponses(draft, ctx);
  const recovery = () => eligible().responses.filter((id) => draft.offers[id].planets.some((p) => p.restore));
  return { draft, ctx, setHealth, eligible, recovery };
}

it("draws two distinct responses from the whole pool, with Joy independent of the draw", () => {
  const { draft, ctx } = visit(1, "Moon", "Mercury");
  ctx.occupants = [];
  const roll = () => 0.1;
  expect(drawResponses(draft, ctx, roll)).toEqual({ responses: ["A", "B"], joy: true });
  expect(drawResponses(draft, ctx, roll, { B: 7 }).responses).toEqual(["B", "A"]);
  ctx.perPlanetState.Mercury.tension = 1;
  expect(drawResponses(draft, ctx, roll)).toEqual({ responses: ["A", "B"], joy: false });
});

it("shifts Home between free and costly responses, counting a shared cost only once", () => {
  const { draft, ctx } = visit(4, "Moon", "Mercury");
  ctx.occupants = [{ planet: "Moon", dignity: "Exaltation" }];
  expect(responseWeights(draft, ctx)).toEqual({ A: 14, B: 6, C: 14, D: 14, E: 6, F: 14 });
  ctx.occupants = [{ planet: "Moon", dignity: "Fall" }];
  expect(responseWeights(draft, ctx)).toEqual({ A: 6, B: 14, C: 6, D: 6, E: 14, F: 6 });
});

it.each([
  { roll: 0.3, first: "B", other: "D", same: "A", uniform: "C" },
  { roll: 0.7, first: "E", other: "C", same: "F", uniform: "D" },
])("weights only the second choice after $first at Creativity", ({ roll, first, other, same, uniform }) => {
  const { draft, ctx, setHealth } = visit(5, "Moon", "Venus");
  setHealth("Moon", 1);
  ctx.occupants = [{ planet: "Moon", dignity: "Exaltation" }];
  expect(drawResponses(draft, ctx, () => roll)).toEqual({ responses: [first, other], joy: true });
  ctx.occupants = [{ planet: "Moon", dignity: "Fall" }];
  expect(drawResponses(draft, ctx, () => roll).responses).toEqual([first, same]);
  expect(drawResponses(draft, ctx, () => roll, {}).responses).toEqual([first, uniform]);
});

it.each([
  { house: 2, weights: { A: 162, B: 79, C: 79, D: 162, E: 119, F: 119 } },
  { house: 6, weights: { A: 162, B: 162, C: 79, D: 79, E: 119, F: 119 } },
  { house: 8, weights: { A: 162, B: 79, C: 79, D: 162, E: 119, F: 119 } },
  { house: 12, weights: { A: 162, B: 79, C: 79, D: 79, E: 119, F: 79 } },
])("house $house weights losses, exchanges and free choices by the terms of each offer", ({ house, weights }) => {
  const { draft, ctx } = visit(house, "Moon");
  ctx.occupants = [];
  expect(responseWeights(draft, ctx)).toEqual(weights);
});

it("uses the combined dignity of lit and dark occupants for both draws at Labor", () => {
  const { draft, ctx, setHealth } = visit(6, "Mercury", "Venus");
  setHealth("Venus", 0);
  ctx.occupants = [{ planet: "Mercury", dignity: "Detriment" }, { planet: "Venus", dignity: "Exaltation" }];
  const roll = () => 0.6;
  expect(drawResponses(draft, ctx, roll).responses).toEqual(["E", "C"]);
  expect(drawResponses(draft, ctx, roll, {}).responses).toEqual(["D", "E"]);
});

it("lists the payer before the recipient at Labor and needs no planet to spend Light", () => {
  const { draft, ctx, setHealth } = visit(6, "Moon", "Sun");
  setHealth("Sun", 0);
  expect(offerSelections(ctx, draft.offers.B)).toEqual([{}]);
  expect(offerSelections(ctx, draft.offers.E)).toEqual([{ chosen: "Sun" }]);
  expect(offerSelections(ctx, draft.offers.D)).toEqual([{ chosen: "Moon", partner: "Sun" }]);
});

it("offers only the available responses when Relationships lacks a second planet", () => {
  const { draft, ctx } = visit(7, "Moon");
  expect(drawResponses(draft, ctx, () => 0).responses).toEqual(["C"]);
  ctx.placements.Moon.gains!.testimony = 24;
  expect(drawResponses(draft, ctx, () => 0).responses).toEqual([]);
});

it("Communication distinguishes two dark planets from a wounded lit planet and a partner", () => {
  const { recovery, setHealth } = visit(3, "Moon", "Venus", "Sun");
  setHealth("Moon", 0);
  expect(recovery()).toEqual(["A"]);
  setHealth("Venus", 0);
  expect(recovery()).toEqual(["A", "C"]);
  setHealth("Sun", 1);
  expect(recovery()).toEqual(["A", "B", "C"]);
});

it.each([
  { house: 9, lit: ["B"], dark: ["C"] },
  { house: 11, lit: ["A", "B"], dark: ["A", "C"] },
])("house $house offers recovery according to the wounded planets", ({ house, lit, dark }) => {
  const { recovery, setHealth } = visit(house, "Moon", "Sun");
  setHealth("Sun", 1);
  expect(recovery()).toEqual(lit);
  setHealth("Sun", 0);
  expect(recovery()).toEqual(dark);
  setHealth("Moon", 1);
  expect(recovery()).toEqual(["A", "B", "C"]);
});

it("requires earned Constitution and room for recovery after giving it up", () => {
  const { eligible, ctx } = visit(2, "Moon");
  ctx.perPlanetState.Moon.tension = 24;
  expect(eligible().responses).not.toContain("C");
  ctx.placements.Moon.gains!.resolve = 12;
  expect(eligible().responses).toContain("C");
  ctx.perPlanetState.Moon.tension = 12;
  expect(eligible().responses).not.toContain("C");
});

it("offers both tied lessons at Pilgrimage and lets the Sun fill new capacity", () => {
  const { eligible, ctx } = visit(9, "Sun");
  ctx.placements.Sun.base = { resolve: 48, testimony: 24, affliction: 24, luck: 12 };
  ctx.placements.Sun.buffs = { resolve: 0, testimony: 0, affliction: 0, luck: 0 };
  expect(eligible()).toEqual({ responses: ["E", "F"], joy: true });
});

it("ranks Achievement leaders among lit planets even when the strongest is capped", () => {
  const { eligible, ctx, setHealth } = visit(10, "Moon", "Sun");
  ctx.placements.Sun.gains!.affliction = 24;
  expect(eligible().responses).not.toContain("B");
  setHealth("Sun", 0);
  expect(eligible().responses).toContain("B");
});

it("lets a dark student learn, but the Moon’s shared lesson needs room for both gains", () => {
  const { draft, eligible, ctx, setHealth } = visit(3, "Moon", "Sun");
  setHealth("Sun", 0);
  expect(eligible().joy).toBe(true);
  ctx.placements.Moon.gains!.testimony = 24;
  expect(offerSelections(ctx, draft.offers.E)).toEqual([{ chosen: "Sun", partner: "Moon" }]);
  expect(eligible().joy).toBe(false);
});

it("requires enough Damage for a sacrifice even from a dark donor", () => {
  const { eligible, ctx, setHealth } = visit(8, "Moon", "Sun");
  setHealth("Sun", 0);
  expect(eligible().responses).toContain("C");
  ctx.placements.Sun.gains!.affliction = 12 - getEffectiveStatsFromPlacement(ctx.placements.Sun).affliction;
  expect(eligible().responses).not.toContain("C");
});
