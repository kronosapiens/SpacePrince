import { beforeEach, describe, expect, it } from "vitest";
import { blankGains, runChart } from "@/game/chart";
import { deriveStatTable, getEffectiveStats, getEffectiveStatsFromPlacement } from "@/game/relational";
import { beginRelationalEncounter } from "@/game/encounter";
import { houseVisit } from "@/game/narrative";
import { mulberry32 } from "@/game/rng";
import { beginRun, enterHouse, enterNode, FIRST_MAP_SEED, isOver, rolloverMap } from "@/game/run";
import { resolveTurn } from "@/game/turn";
import { loadPrince, savePrince } from "@/state/prince";
import type { PlanetName, PlanetStats, Run } from "@/game/types";
import { createStubPrince } from "./fixtures";

const prince = createStubPrince();
const gain = (run: Run, planet: PlanetName, stat: keyof PlanetStats, amount: number): Run =>
  ({ ...run, gains: { ...run.gains, [planet]: { ...run.gains[planet], [stat]: run.gains[planet][stat] + amount } } });

describe("run gains", () => {
  beforeEach(() => localStorage.clear());

  it("raise effective stats, Resolve, and the stat table once, leaving the natal chart alone", () => {
    const run = gain(gain(beginRun(1), "Mars", "resolve", 12), "Mars", "luck", 12);
    const chart = runChart(prince.chart, run);
    expect(runChart(chart, run)).toEqual(chart);
    expect(getEffectiveStatsFromPlacement(chart.planets.Mars).resolve).toBe(getEffectiveStatsFromPlacement(prince.chart.planets.Mars).resolve + 12);
    expect(getEffectiveStats(chart, "Mars").luck).toBe(getEffectiveStats(prince.chart, "Mars").luck + 12);
    expect(prince.chart.planets.Mars.gains).toBeUndefined();
    const table = deriveStatTable(chart.planets.Mars);
    const row = (key: keyof PlanetStats) => table.rows.find((r) => r.key === key)!;
    expect(row("resolve")).toMatchObject({ gains: 12, total: table.totals.resolve });
    expect(row("luck")).toMatchObject({ gains: 12, total: table.totals.luck });
    for (const r of table.rows) expect(r.core + r.placement + r.gains).toBe(r.total);
  });

  it("lower effective stats and the stat table when a stat is given up", () => {
    const run = gain(beginRun(1), "Moon", "affliction", -12);
    const moon = runChart(prince.chart, run).planets.Moon;
    expect(getEffectiveStatsFromPlacement(moon).affliction).toBe(getEffectiveStats(prince.chart, "Moon").affliction - 12);
    const row = deriveStatTable(moon).rows.find((r) => r.key === "affliction")!;
    expect(row).toMatchObject({ gains: -12, total: row.core + row.placement - 12 });
  });

  it("keeps both charts' Fortune bonuses through turns and reloads, separate from lasting gains", () => {
    const run = gain({ ...beginRun(42, FIRST_MAP_SEED), mapsCompleted: 6 }, "Mercury", "testimony", 12);
    const entered = enterNode({
      run, chart: prince.chart, nodeId: "2C", lifetimeRelationalEncounterCount: 1, encounterIdSeed: 7,
    });
    expect(entered.encounter).toMatchObject({ kind: "relational", fortunate: ["Mercury"] });
    const chart = runChart(prince.chart, entered);
    const before = getEffectiveStats(runChart(prince.chart, run), "Mercury");
    const boosted = { ...before, testimony: before.testimony + 12, affliction: before.affliction + 12 };
    expect(getEffectiveStats(chart, "Mercury")).toEqual(boosted);
    expect(deriveStatTable(chart.planets.Mercury).rows.find((r) => r.key === "testimony"))
      .toMatchObject({ gains: 12, bonus: 12, total: boosted.testimony });
    const result = resolveTurn(entered, chart, "Mercury", "Affliction", () => 0)!;
    expect(result.encounterEnded).toBe(false);
    expect(result.log.opponentDelta).toBe(boosted.affliction);
    expect(result.run.gains).toEqual(run.gains);
    const otherMoon = result.encounter.opponentChart.planets.Moon;
    expect(otherMoon.fortunate).toBe("relational");
    savePrince({ ...prince, runs: [result.run] });
    const saved = loadPrince()!.runs[0]!;
    if (saved.encounter?.kind !== "relational") throw new Error("Expected a saved relational encounter");
    expect(getEffectiveStats(saved.encounter.opponentChart, "Moon")).toEqual(getEffectiveStatsFromPlacement(otherMoon));
    expect(getEffectiveStats(runChart(prince.chart, saved), "Mercury")).toEqual(boosted);
    expect(getEffectiveStats(runChart(chart, { ...saved, encounter: null }), "Mercury")).toEqual(before);
  });

  it("last from a narrative choice through later encounters and maps, and reset at a new run", () => {
    const run = enterHouse(beginRun(3), prince.chart, 9);
    const next = houseVisit(run, prince)!.resolve("joy", { chosen: "Sun" })!;
    expect(next.gains.Sun.resolve).toBe(12);
    const relational = { ...next, encounter: beginRelationalEncounter({ run: next, opponentSeed: 5, lifetimeRelationalEncounterCount: 64 }) };
    const turn = resolveTurn(relational, prince.chart, "Sun", "Testimony", mulberry32(1))!;
    expect(turn.run.gains).toEqual(next.gains);
    const crossed = rolloverMap({ ...turn.run, encounter: null }, 9);
    expect(crossed.gains).toEqual(next.gains);
    savePrince({ ...prince, runs: [crossed] });
    expect(loadPrince()!.runs[0]!.gains).toEqual(next.gains);
    expect(beginRun(4).gains).toEqual(blankGains());
  });

  it("preserve gained Resolve when reloading", () => {
    const run = gain(beginRun(5), "Moon", "resolve", 12);
    run.state.Moon.tension = getEffectiveStatsFromPlacement(prince.chart.planets.Moon).resolve + 6;
    savePrince({ ...prince, runs: [run] });
    expect(loadPrince()!.runs[0]!.state.Moon.tension).toBe(run.state.Moon.tension);
  });

  it("keep a planet lit in a relational encounter through a blow its natal Resolve could not hold", () => {
    const base = beginRun(3);
    const encounter = beginRelationalEncounter({ run: base, opponentSeed: 5, lifetimeRelationalEncounterCount: 64 });
    encounter.opponentActions[0] = "Affliction";
    const incoming = getEffectiveStats(encounter.opponentChart, encounter.sequence[0]!).affliction;
    const tension = Math.max(0, getEffectiveStatsFromPlacement(prince.chart.planets.Sun).resolve - incoming);
    const run: Run = { ...base, encounter, state: { ...base.state, Sun: { tension } } };
    expect(resolveTurn(run, prince.chart, "Sun", "Testimony", () => 0)!.log.playerCombust).toBe(true);
    const gained = resolveTurn(gain(run, "Sun", "resolve", incoming), prince.chart, "Sun", "Testimony", () => 0)!;
    expect(gained.log.playerCombust).toBe(false);
    expect(gained.run.state.Sun.tension).toBe(tension + incoming);
  });

  it("affect whether the last planet has any Health left", () => {
    const run = beginRun(6);
    run.state.Moon = { tension: getEffectiveStatsFromPlacement(prince.chart.planets.Moon).resolve };
    expect(isOver(run, prince.chart, 0)).toBe(true);
    expect(isOver(gain(run, "Moon", "resolve", 12), prince.chart, 0)).toBe(false);
  });
});
