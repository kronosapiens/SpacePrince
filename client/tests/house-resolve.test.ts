import { expect, it } from "vitest";
import type { Response } from "@/data/house-offers";
import { runChart } from "@/game/chart";
import { remainingResolve } from "@/game/combust";
import { houseVisit } from "@/game/narrative";
import { getEffectiveStats } from "@/game/relational";
import { beginRun, enterHouse, enterNode, FIRST_MAP_SEED, isOver } from "@/game/run";
import type { PlanetName, Run } from "@/game/types";
import { createStubPrince } from "./fixtures";

const prince = createStubPrince({ seed: 760, numRelationalEncounters: 1 });
const { chart, numRelationalEncounters } = prince;
const health = (run: Run, p: PlanetName) => remainingResolve(runChart(chart, run).planets[p], run.state[p]);
function setMercuryHealth(run: Run, health = 0) {
  run.state.Mercury.tension = getEffectiveStats(chart, "Mercury").resolve - health;
}

// Exercise a real draw without fixing the weights or the order of the offers.
function visit(house: number, id: Response, prepare?: (run: Run) => void) {
  for (let seed = 1; seed <= 100; seed++) {
    const before = beginRun(seed, FIRST_MAP_SEED);
    prepare?.(before);
    const run = enterNode({
      run: before, chart, nodeId: "2C", forceNarrativeHouse: house,
      lifetimeRelationalEncounterCount: numRelationalEncounters,
    });
    const { options, resolve } = houseVisit(run, prince)!;
    const option = options.find((o) => o.id === id);
    if (option) return { options, resolve, option, run };
  }
  throw new Error(`No draw of ${house} ${id}`);
}

it("at I, grants Stamina at zero Health without restoring Health", () => {
  const { resolve } = visit(1, "A", setMercuryHealth);
  const next = resolve("A", { chosen: "Mercury" })!;
  expect(next.gains.Mercury.resolve).toBe(12);
  expect(health(next, "Mercury")).toBe(0);
});

it.each([0, 1])("at XII, spends all Health and restores a partner starting at %i Health", (start) => {
  const { run, option, resolve } = visit(12, "C", (r) => setMercuryHealth(r, start));
  const pair = { chosen: "Moon", partner: "Mercury" } as const;
  expect(option.selections).toEqual([pair]);
  expect(resolve("C", { chosen: "Mercury", partner: "Moon" })).toBeNull();
  const next = resolve("C", pair)!;
  expect(health(next, "Moon")).toBe(0);
  expect(health(next, "Mercury")).toBe(start + 24);
  expect(next.map.outcomes[run.map.currentNodeId]!.combusts).toEqual(["Moon"]);
  expect(isOver(next, chart, numRelationalEncounters)).toBe(false);
  expect(houseVisit(next, prince)).toBeNull();
});

it("ends the run when a fixed cost exhausts the last planet, even if it gains Stamina", () => {
  const { resolve } = visit(6, "C", (run) => {
    setMercuryHealth(run);
    run.state.Moon.tension = getEffectiveStats(chart, "Moon").resolve - 24;
  });
  const next = resolve("C", { chosen: "Moon" })!;
  expect(next.gains.Moon.resolve).toBe(12);
  expect(health(next, "Moon")).toBe(0);
  expect(isOver(next, chart, numRelationalEncounters)).toBe(true);
});

it("at II, spends earned Stamina before capping the restoration", () => {
  const { run, resolve } = visit(2, "C", (run) => {
    run.gains.Moon.resolve = 24;
    run.state.Moon.tension = 24;
  });
  const next = resolve("C", { chosen: "Moon" })!;
  expect(next.gains.Moon.resolve).toBe(12);
  expect(health(next, "Moon")).toBe(health(run, "Moon") + 12);
});

it("keeps a Light price visible but disabled until it can be paid in full", () => {
  const { run, option, resolve } = visit(6, "B");
  expect(option.selections).toEqual([]);
  expect(resolve("B")).toBeNull();
  const paid = houseVisit({ ...run, light: 12 }, prince)!;
  expect(paid.options.find((o) => o.id === "B")!.selections).toEqual([{}]);
  expect(paid.resolve("B", { chosen: "Moon" })).toBeNull();
  const next = paid.resolve("B")!;
  expect(next.light).toBe(0);
  expect(next.map.outcomes[run.map.currentNodeId]!.lightDelta).toBe(-12);
});

it("at VIII, takes Damage from a donor at zero Health and leaves the recipient's new capacity empty", () => {
  const { run, resolve } = visit(8, "C", setMercuryHealth);
  const next = resolve("C", { chosen: "Moon", partner: "Mercury" })!;
  expect(next.gains.Mercury.affliction).toBe(-12);
  expect(health(next, "Mercury")).toBe(0);
  expect(next.gains.Moon.resolve).toBe(24);
  expect(health(next, "Moon")).toBe(health(run, "Moon"));
});

it("at VII, assigns the shared cost and different gains in selection order", () => {
  const { run, resolve } = visit(7, "D");
  expect(resolve("D", { chosen: "Mercury", partner: "Mercury" })).toBeNull();
  const next = resolve("D", { chosen: "Mercury", partner: "Moon" })!;
  expect(next.gains.Mercury).toMatchObject({ testimony: 12, affliction: 0 });
  expect(next.gains.Moon).toMatchObject({ testimony: 0, affliction: 12 });
  for (const p of ["Moon", "Mercury"] as const) expect(health(next, p)).toBe(health(run, p) - 12);
});

it("at III, a student needs a stronger teacher, who gains Healing only through Joy", () => {
  const { option, resolve } = visit(3, "E", setMercuryHealth);
  const lesson = { chosen: "Mercury", partner: "Moon" } as const;
  expect(option.selections).toEqual([lesson]);
  expect(resolve("E", { chosen: "Mercury" })).toBeNull();
  const ordinary = resolve("E", lesson)!;
  expect(ordinary.encounter).toMatchObject({ joy: false });
  expect(ordinary.gains.Mercury).toMatchObject({ testimony: 12, luck: 0 });
  expect(ordinary.gains.Moon.testimony).toBe(0);
  expect(health(ordinary, "Mercury")).toBe(0);
  const joy = resolve("joy", lesson)!;
  expect(joy.gains.Moon.testimony).toBe(12);
  expect(joy.gains.Mercury.testimony).toBe(12);
  expect(joy.encounter).toMatchObject({ joy: true });
});

it("at III, lets a full-health roster with identical stats leave when nobody can teach", () => {
  const visitor = createStubPrince({ seed: 1683, numRelationalEncounters: 2 });
  const run = enterHouse(beginRun(4), visitor.chart, 3);
  // A gain in Creativity brings the Moon level with Mercury and Venus.
  run.gains.Moon.affliction = 12;
  run.gains.Moon.testimony = 12;
  const { options, resolve } = houseVisit(run, visitor)!;
  expect(options.map((o) => o.id)).toEqual(["leave"]);
  expect(resolve("leave")).toMatchObject({
    encounter: { resolved: true, joy: false }, state: run.state, gains: run.gains, light: run.light,
  });
});

it("at I, previews only the drawn choices without changing the arrival", () => {
  const { run, options, resolve } = visit(1, "A");
  const undrawn = options.some((o) => o.id === "B") ? "C" : "B";
  const target = { chosen: "Moon" } as const;
  expect(resolve(undrawn, target)).toBeNull();
  const before = structuredClone(run);
  const preview = resolve("joy", target)!;
  expect(preview.gains.Moon.luck).toBe(12);
  const again = houseVisit(run, prince)!;
  expect(again.options).toEqual(options);
  expect(again.resolve("joy", target)).toEqual(preview);
  expect(run).toEqual(before);
  expect(houseVisit({ ...run, encounter: null }, prince)).toBeNull();
});
