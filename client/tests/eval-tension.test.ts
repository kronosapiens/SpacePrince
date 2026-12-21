import { afterEach, describe, expect, it, vi } from "vitest";
import { playEncounter, snapshot, type PlayContext, type Policy, type Step } from "@/eval/play";
import { runChart } from "@/game/chart";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { beginRelationalEncounter, beginNarrativeEncounter } from "@/game/encounter";
import { beginRun } from "@/game/run";
import { relationalTurnRng } from "@/game/turn";
import { PLANETS } from "@/game/data";
import type { Prince, Run } from "@/game/types";
import { createStubPrince } from "./fixtures";

const policy: Policy = {
  route: (_play, _run, ids) => ids[0]!,
  relational: () => ({ planet: "Moon", verb: "Testimony" }),
  narrative: () => ({ optionId: "second", selection: { chosen: "Venus" } }),
};
const context = (prince: Prince): PlayContext => ({ prince, policy,
  trial: { chartSeed: 7, gameSeed: 2, strategy: "random", strategySeed: 0 }, rng: () => .5, turnRng: relationalTurnRng });
const capacity = (prince: Prince, run: Run, roster = PLANETS) => {
  const chart = runChart(prince.chart, run);
  return roster.reduce((sum, p) => sum + Math.max(0, getEffectiveStatsFromPlacement(chart.planets[p]).resolve - run.state[p].tension), 0);
};

describe("evaluation tension ledger", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each(["Affliction", "Testimony"] as const)("counts actual direct, propagated and inverted effects of %s", (verb) => {
    vi.spyOn(Date, "now").mockReturnValue(0);
    const prince = createStubPrince({ numRelationalEncounters: 2 });
    prince.chart.planets.Moon.sign = "Aries";
    prince.chart.planets.Mercury.sign = "Gemini";
    prince.chart.planets.Venus.sign = "Libra";
    const run = beginRun(2);
    run.gains.Moon.resolve = 24; // Keep the Moon lit so a 36-point hit propagates.
    const encounter = beginRelationalEncounter({ run, opponentSeed: 99, lifetimeRelationalEncounterCount: prince.numRelationalEncounters });
    encounter.sequence = ["Moon"];
    encounter.opponentActions = [verb];
    encounter.opponentChart.planets.Moon.base.affliction = 36;
    encounter.opponentChart.planets.Moon.base.testimony = 36;
    encounter.opponentChart.planets.Moon.buffs.affliction = 0;
    encounter.opponentChart.planets.Moon.buffs.testimony = 0;
    for (const p of PLANETS) encounter.opponentState[p].tension = 0;
    run.encounter = encounter;
    if (verb === "Testimony") {
      run.state.Moon.tension = 12;
      run.state.Mercury.tension = 12;
      run.state.Venus.tension = getEffectiveStatsFromPlacement(prince.chart.planets.Venus).resolve - 6;
    } else run.state.Venus.tension = 24;
    const before = structuredClone(run), steps: Step[] = [];
    const next = playEncounter(context(prince), run, (step) => steps.push(step));
    expect(run).toEqual(before);
    expect(next).toEqual(playEncounter(context(prince), run));
    const step = steps[0]!;
    if (step.kind !== "turn") throw new Error("Expected a turn");
    expect(step.tensionChange).toEqual(verb === "Affliction"
      ? { created: 42, eased: 18, directAffliction: 36, propagatedAffliction: 6, invertedTestimonyCreated: 0,
        directTestimony: 0, propagatedTestimony: 0, invertedAfflictionEased: 18 }
      : { created: 6, eased: 18, directAffliction: 0, propagatedAffliction: 0, invertedTestimonyCreated: 6,
        directTestimony: 12, propagatedTestimony: 6, invertedAfflictionEased: 0 });
    expect(capacity(prince, next, encounter.roster) - capacity(prince, run, encounter.roster))
      .toBe(step.tensionChange.eased - step.tensionChange.created);
    if (verb === "Testimony") expect(step.combusts).toEqual(["Venus"]);
  });

  it("separates the Light and Health paid from the new capacity at Livelihood", () => {
    const prince = createStubPrince();
    prince.chart.planets.Venus.dignity = "Neutral";
    const run = beginRun(2);
    run.light = 36;
    run.encounter = beginNarrativeEncounter({ run, house: 2, scenarioId: "house-02-taurus" });
    const before = snapshot(run), steps: Step[] = [];
    const next = playEncounter(context(prince), run, (step) => steps.push(step));
    expect(steps).toMatchObject([{
      kind: "narrative", lightDelta: -36, revivals: [],
      tensionChange: { created: 36, eased: 0, revivalRecovery: 0, resolveGain: 24 },
    }]);
    expect(capacity(prince, next) - capacity(prince, run)).toBe(-12);
    expect(snapshot(run)).toEqual(before);
  });

  it("records both planets and counts their combined payment at Home", () => {
    const prince = createStubPrince();
    for (const p of ["Venus", "Moon"] as const) prince.chart.planets[p].dignity = "Neutral";
    const run = beginRun(2);
    run.encounter = beginNarrativeEncounter({ run, house: 4, scenarioId: "house-04-cancer" });
    const play: PlayContext = { ...context(prince), policy: {
      ...policy, narrative: () => ({ optionId: "second", selection: { chosen: "Venus", partner: "Moon" } }),
    } };
    const steps: Step[] = [];
    const next = playEncounter(play, run, (step) => steps.push(step));
    expect(steps).toMatchObject([{
      kind: "narrative", chosen: "Venus", partner: "Moon", lightDelta: 0,
      tensionChange: { created: 48, resolveGain: 24 },
    }]);
    expect(capacity(prince, next) - capacity(prince, run)).toBe(-24);
  });
});
