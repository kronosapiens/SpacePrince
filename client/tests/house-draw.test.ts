import { expect, it } from "vitest";
import { HOUSE_OFFERS, type Response } from "@/data/house-offers";
import { drawResponses, eligibleResponses, responseWeights } from "@/game/house-draw";
import { narrativeContext } from "@/game/narrative";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { beginRun } from "@/game/run";
import type { PlanetName } from "@/game/types";
import { createStubPrince } from "./fixtures";

function visit(house: number, ...unlocked: PlanetName[]) {
  const row = HOUSE_OFFERS[house - 1]!;
  const ctx = narrativeContext(createStubPrince({ seed: 760 }), beginRun(42), house);
  ctx.unlocked = unlocked;
  ctx.occupants = [];
  const setHealth = (name: PlanetName, health: number) => {
    ctx.perPlanetState[name].tension = getEffectiveStatsFromPlacement(ctx.placements[name]).resolve - health;
  };
  const draw = (roll: number) => drawResponses(row, ctx, () => roll).map((o) => o.id);
  const eligible = () => {
    const { responses, joy } = eligibleResponses(row, ctx);
    return { responses: responses.map((o) => o.id), joy: joy.length > 0 };
  };
  const selections = (id: Response) => eligibleResponses(row, ctx).responses.find((o) => o.id === id)?.selections ?? [];
  const recovery = () => eligible().responses.filter((id) => row.offers[id].planets.some((p) => p.restore));
  return { row, ctx, setHealth, draw, eligible, selections, recovery };
}

it("draws two distinct responses from the whole pool, with Joy independent of the draw", () => {
  const { draw, ctx } = visit(1, "Moon", "Mercury");
  expect(draw(0.1)).toEqual(["A", "B", "joy"]);
  ctx.perPlanetState.Mercury.tension = 1;
  expect(draw(0.1)).toEqual(["A", "B"]);
  expect(visit(1, "Moon").draw(0.1)).toEqual(["A", "B"]);
});

it("shifts Home between free and costly responses, counting a shared cost only once", () => {
  const { row, ctx } = visit(4, "Moon", "Mercury");
  ctx.occupants = [{ planet: "Moon", dignity: "Exaltation" }];
  expect(responseWeights(row, ctx)).toEqual({ A: 84, B: 36, C: 84, D: 84, E: 36, F: 84 });
  ctx.occupants = [{ planet: "Moon", dignity: "Fall" }];
  expect(responseWeights(row, ctx)).toEqual({ A: 36, B: 84, C: 36, D: 36, E: 84, F: 36 });
});

it.each([
  { roll: 0.3, first: "B", other: "D", same: "A", uniform: "C" },
  { roll: 0.7, first: "E", other: "C", same: "F", uniform: "D" },
])("weights only the second choice after $first at Creativity", ({ roll, first, other, same, uniform }) => {
  const { draw, ctx, setHealth } = visit(5, "Moon", "Venus");
  setHealth("Moon", 1);
  ctx.occupants = [{ planet: "Moon", dignity: "Exaltation" }];
  expect(draw(roll)).toEqual([first, other, "joy"]);
  ctx.occupants = [{ planet: "Moon", dignity: "Fall" }];
  expect(draw(roll)).toEqual([first, same, "joy"]);
  ctx.occupants = [];
  expect(draw(roll)).toEqual([first, uniform, "joy"]);
});

it.each([
  { house: 2, weights: { A: 84, B: 60, C: 36, D: 84, E: 60, F: 60 } },
  { house: 6, weights: { A: 84, B: 84, C: 36, D: 36, E: 60, F: 60 } },
  { house: 8, weights: { A: 84, B: 60, C: 60, D: 84, E: 60, F: 60 } },
  { house: 12, weights: { A: 84, B: 60, C: 36, D: 36, E: 60, F: 36 } },
])("house $house weights losses, exchanges and free choices by the terms of each offer", ({ house, weights }) => {
  const { row, ctx } = visit(house, "Moon");
  expect(responseWeights(row, ctx)).toEqual(weights);
});

it("uses the combined dignity of all unlocked occupants for both draws at Labor", () => {
  const { row, draw, ctx, setHealth } = visit(6, "Mercury", "Venus");
  setHealth("Venus", 0);
  ctx.occupants = [{ planet: "Mercury", dignity: "Detriment" }, { planet: "Venus", dignity: "Exaltation" }];
  expect(draw(0.6)).toEqual(["E", "C"]);
  expect(responseWeights(row, ctx)).toEqual({ A: 72, B: 72, C: 36, D: 36, E: 72, F: 72 });
});

it("lists the payer before the recipient at Labor and needs no planet to spend Light", () => {
  const { selections, setHealth } = visit(6, "Moon", "Sun");
  setHealth("Sun", 0);
  expect(selections("B")).toEqual([{}]);
  expect(selections("E")).toEqual([{ chosen: "Sun" }]);
  expect(selections("D")).toEqual([{ chosen: "Moon", partner: "Sun" }]);
});

it("requires each payer to have the full Health price before receiving a gain", () => {
  const { selections, setHealth } = visit(7, "Moon", "Mercury");
  setHealth("Moon", 24);
  setHealth("Mercury", 6);
  expect(selections("A")).toEqual([{ chosen: "Moon", partner: "Mercury" }]);
  expect(selections("D")).toEqual([]);
});

it("offers only the available responses when Relationships lacks a second planet", () => {
  const { draw, ctx } = visit(7, "Moon");
  expect(draw(0)).toEqual(["C"]);
  ctx.placements.Moon.gains!.testimony = 24;
  expect(draw(0)).toEqual(["leave"]);
});

it("at Communication, only the shared restore requires both planets to be missing Health", () => {
  const { recovery, setHealth, selections } = visit(3, "Moon", "Venus");
  setHealth("Moon", 0);
  expect(recovery()).toEqual(["A", "B"]);
  expect(selections("B")).toEqual([{ chosen: "Moon", partner: "Venus" }]);
  setHealth("Venus", 1);
  expect(recovery()).toEqual(["A", "B", "C"]);
});

it("at The Hidden, a planet must have Health to give it all up", () => {
  const { selections, setHealth } = visit(12, "Moon", "Sun");
  setHealth("Moon", 1);
  setHealth("Sun", 0);
  expect(selections("B")).toEqual([{ chosen: "Moon" }]);
  expect(selections("C")).toEqual([{ chosen: "Moon", partner: "Sun" }]);
});

it("requires earned Stamina and room for recovery after giving it up", () => {
  const { eligible, ctx } = visit(2, "Moon");
  ctx.perPlanetState.Moon.tension = 24;
  expect(eligible().responses).not.toContain("C");
  ctx.placements.Moon.gains!.resolve = 12;
  expect(eligible().responses).toContain("C");
  ctx.perPlanetState.Moon.tension = 12;
  expect(eligible().responses).not.toContain("C");
});

it("requires the entire gain to fit before offering training", () => {
  const { ctx, eligible } = visit(1, "Moon");
  ctx.placements.Moon.gains = { resolve: 132, affliction: 12, testimony: 24, luck: 0 };
  expect(eligible().responses).toEqual(["A", "F"]);
});

it.each([
  { house: 9, id: "C" },
  { house: 11, id: "B" },
] as const)("house $house accepts all planets tied for least Health, including zero", ({ house, id }) => {
  const { selections, setHealth } = visit(house, "Moon", "Mercury", "Sun");
  setHealth("Moon", 0);
  setHealth("Mercury", 1);
  setHealth("Sun", 0);
  expect(selections(id)).toEqual([{ chosen: "Moon" }, { chosen: "Sun" }]);
});

it("offers both tied lessons at Pilgrimage and lets the Sun fill new capacity", () => {
  const { eligible, ctx } = visit(9, "Sun");
  ctx.placements.Sun.base = { resolve: 48, testimony: 24, affliction: 24, luck: 12 };
  ctx.placements.Sun.buffs = { resolve: 0, testimony: 0, affliction: 0, luck: 0 };
  expect(eligible()).toEqual({ responses: ["E", "F"], joy: true });
});

it("allows a planet at zero Health to train only its lowest stats at Pilgrimage", () => {
  const { ctx, setHealth, selections } = visit(9, "Moon", "Sun");
  ctx.placements.Sun.base = { resolve: 48, testimony: 24, affliction: 36, luck: 12 };
  ctx.placements.Sun.buffs = { resolve: 0, testimony: 0, affliction: 0, luck: 0 };
  setHealth("Sun", 0);
  expect(selections("E")).toContainEqual({ chosen: "Sun" });
  expect(selections("F")).not.toContainEqual({ chosen: "Sun" });
});

it("at Achievement, the leader keeps its rank even at zero Health or the gain limit", () => {
  const { selections, ctx, setHealth } = visit(10, "Moon", "Sun");
  setHealth("Sun", 0);
  expect(selections("B")).toEqual([{ chosen: "Sun" }]);
  expect(selections("F")).toEqual([]);
  ctx.placements.Sun.gains!.affliction = 24;
  expect(selections("B")).toEqual([]);
});

it("allows a lesson when both planets have zero Health", () => {
  const { selections, setHealth } = visit(3, "Moon", "Sun", "Mercury");
  setHealth("Moon", 0);
  setHealth("Sun", 0);
  expect(selections("E")).toContainEqual({ chosen: "Sun", partner: "Moon" });
});

it("the Moon’s shared lesson needs room for both gains", () => {
  const { selections, eligible, ctx, setHealth } = visit(3, "Moon", "Sun");
  setHealth("Sun", 0);
  expect(eligible().joy).toBe(true);
  ctx.placements.Moon.gains!.testimony = 24;
  expect(selections("E")).toEqual([{ chosen: "Sun", partner: "Moon" }]);
  expect(eligible().joy).toBe(false);
});

it("requires enough Damage for a sacrifice regardless of the donor's Health", () => {
  const { selections, ctx, setHealth } = visit(8, "Moon", "Sun");
  const pair = { chosen: "Moon", partner: "Sun" };
  expect(selections("C")).toContainEqual(pair);
  setHealth("Sun", 0);
  expect(selections("C")).toContainEqual(pair);
  ctx.placements.Sun.gains!.affliction = 12 - getEffectiveStatsFromPlacement(ctx.placements.Sun).affliction;
  expect(selections("C")).not.toContainEqual(pair);
});
