import { describe, expect, it } from "vitest";
import { runChart } from "@/game/chart";
import { remainingResolve } from "@/game/combust";
import { previewCrossing, type CrossingVisit } from "@/game/crossing";
import { getEffectiveStats } from "@/game/relational";
import { beginRun } from "@/game/run";
import type { PlanetName } from "@/game/types";
import { createStubPrince } from "./fixtures";

function setup(map = 3, light = 24) {
  const prince = createStubPrince({ numRelationalEncounters: 2 });
  const run = { ...beginRun(42), mapsCompleted: map - 1, light };
  const visit: CrossingVisit = { run, relinquished: [] };
  const health = (v: CrossingVisit, planet: PlanetName) =>
    remainingResolve(runChart(prince.chart, v.run).planets[planet], v.run.state[planet]);
  return { prince, run, visit, health };
}

describe("The Crossing", () => {
  it("raises the restore price each map and pays 12 Light per release", () => {
    for (const [index, price] of [48, 60, 72, 84, 96, 108].entries()) {
      const { prince, run, visit } = setup(index + 1, price);
      run.gains.Moon.affliction = 12;
      run.state.Moon.tension = 12;
      expect(previewCrossing(prince, visit, { kind: "restore", target: "Moon" })!.run.light).toBe(0);
      const sale = previewCrossing(prince, visit, { kind: "relinquish", planet: "Moon", stat: "affliction" })!;
      expect(sale.run.light).toBe(price + 12);
    }
  });

  it("can fund restoration immediately and relinquish from a newly lit planet", () => {
    const { prince, run, visit, health } = setup(1, 36);
    run.state.Moon.tension = 18;
    run.state.Venus.tension = getEffectiveStats(prince.chart, "Venus").resolve;
    run.gains.Venus.luck = 12;
    run.gains.Moon.affliction = 24;
    const restore = { kind: "restore", target: "Venus" } as const;
    expect(previewCrossing(prince, visit, restore)).toBeNull();
    const fortune = { kind: "relinquish", planet: "Venus", stat: "luck" } as const;
    expect(previewCrossing(prince, visit, fortune)).toBeNull();

    const give = { kind: "relinquish", planet: "Moon", stat: "affliction" } as const;
    const paid = previewCrossing(prince, visit, give)!;
    expect(paid.run.light).toBe(48);
    expect(paid.run.gains.Moon.affliction).toBe(12);
    const healed = previewCrossing(prince, paid, restore)!;
    expect(healed.run.light).toBe(0);
    expect(healed.run.state.Moon.tension).toBe(18);
    expect(health(healed, "Venus")).toBe(24);
    expect(previewCrossing(prince, healed, give)).toBeNull();
    const next = previewCrossing(prince, healed, fortune)!;
    expect(next.run.light).toBe(12);
    expect(next.run.gains.Venus.luck).toBe(0);
    expect(next.relinquished).toEqual(["Moon", "Venus"]);
    expect(run.light).toBe(36);
    expect(run.gains.Moon.affliction).toBe(24);
    expect(health(visit, "Venus")).toBe(0);
  });

  it("charges the full price for repeated and partial restores until full or short of Light", () => {
    const { prince, run, visit } = setup(4, 335);
    run.state.Mercury.tension = 30;
    run.state.Venus.tension = 36;
    const mercury = { kind: "restore", target: "Mercury" } as const;
    const venus = { kind: "restore", target: "Venus" } as const;
    const first = previewCrossing(prince, visit, mercury)!;
    expect(first.run.state.Mercury.tension).toBe(6);
    const full = previewCrossing(prince, first, mercury)!;
    expect(full.run.state.Mercury.tension).toBe(0);
    expect(full.run.light).toBe(167);
    expect(previewCrossing(prince, full, mercury)).toBeNull();
    const next = previewCrossing(prince, full, venus)!;
    expect(next.run.state.Venus.tension).toBe(12);
    expect(next.run.light).toBe(83);
    expect(previewCrossing(prince, next, venus)).toBeNull();
  });

  it("keeps starting stats, locked planets and the last Health out of the exchange", () => {
    const { run, prince, visit, health } = setup();
    run.gains.Moon.resolve = 12;
    run.gains.Saturn.luck = 12;
    run.state.Moon.tension = health(visit, "Moon") - 12;
    expect(previewCrossing(prince, visit, { kind: "relinquish", planet: "Moon", stat: "affliction" })).toBeNull();
    expect(previewCrossing(prince, visit, { kind: "relinquish", planet: "Saturn", stat: "luck" })).toBeNull();
    const give = { kind: "relinquish", planet: "Moon", stat: "resolve" } as const;
    expect(previewCrossing(prince, visit, give)).toBeNull();
    run.state.Moon.tension -= 1;
    expect(health(previewCrossing(prince, visit, give)!, "Moon")).toBe(1);
  });

  it("cannot restore a spent chart", () => {
    const { prince, run, visit, health } = setup(1, 48);
    for (const p of ["Moon", "Mercury", "Venus"] as const) run.state[p].tension = health(visit, p);
    expect(previewCrossing(prince, visit, { kind: "restore", target: "Moon" })).toBeNull();
  });

  it("releases every gained step at the seventh crossing without advancing the map", () => {
    const { prince, run, visit, health } = setup(7, 500);
    run.gains.Moon.affliction = 24;
    run.gains.Moon.testimony = 12;
    run.gains.Moon.luck = -12;
    run.gains.Venus.resolve = 24;
    run.gains.Venus.luck = 12;
    run.state.Venus.tension = health(visit, "Venus");
    run.gains.Saturn.testimony = 12;
    const before = structuredClone({ prince, visit });
    expect(previewCrossing(prince, visit, { kind: "restore", target: "Venus" })).toBeNull();
    expect(previewCrossing(prince, visit, { kind: "relinquish", planet: "Moon", stat: "affliction" })).toBeNull();
    const next = previewCrossing(prince, visit, { kind: "release" })!;
    expect(next.run.light).toBe(500 + 6 * 12);
    expect(next.run.mapsCompleted).toBe(6);
    expect(next.run.gains.Moon).toEqual({ affliction: 0, testimony: 0, resolve: 0, luck: -12 });
    expect(next.run.gains.Venus).toEqual({ affliction: 0, testimony: 0, resolve: 0, luck: 0 });
    expect(next.run.gains.Saturn.testimony).toBe(12);
    expect(health(next, "Venus")).toBe(0);
    expect({ prince, visit }).toEqual(before);
    expect(previewCrossing(prince, next, { kind: "release" })).toBeNull();
  });

  it("keeps gained stats available only for individual trades before the seventh crossing", () => {
    const { prince, run, visit } = setup(6);
    run.gains.Moon.affliction = 12;
    expect(previewCrossing(prince, visit, { kind: "release" })).toBeNull();
  });
});
