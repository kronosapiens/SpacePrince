import { afterEach, describe, expect, it, vi } from "vitest";
import { getScenario } from "@/data/narrative-scenarios";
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
  narrative: () => ({ optionId: "restore", selection: { chosen: "Venus" } }),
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

  it("counts paid group healing from zero separately and charges Light once", () => {
    const prince = createStubPrince();
    prince.chart.ascendantSign = "Aries";
    for (const p of PLANETS) prince.chart.planets[p].sign = "Taurus";
    const run = beginRun(2);
    run.light = 96;
    run.state.Venus.tension = getEffectiveStatsFromPlacement(prince.chart.planets.Venus).resolve;
    run.state.Mercury.tension = 12;
    run.encounter = beginNarrativeEncounter({ run, house: 3, scenarioId: "house-03-gemini" });
    const play = { ...context(prince), policy: { ...policy, narrative: () => ({ optionId: "joy", selection: {} }) } };
    const steps: Step[] = [];
    const next = playEncounter(play, run, (step) => steps.push(step));
    expect(steps).toMatchObject([{
      kind: "narrative", lightDelta: -96, revivals: ["Venus"],
      tensionChange: { eased: 12, revivalRecovery: 24 },
    }]);
    expect(capacity(prince, next) - capacity(prince, run)).toBe(36);
  });

  it.each([{ revived: false, recovery: "ordinary easing" }, { revived: true, recovery: "revival recovery" }])("separates max Health given up from $recovery", ({ revived }) => {
    const prince = createStubPrince();
    prince.chart.ascendantSign = "Aries";
    for (const p of PLANETS) prince.chart.planets[p].sign = "Taurus";
    const run = beginRun(2);
    run.gains.Venus.resolve = 24;
    const resolve = getEffectiveStatsFromPlacement(runChart(prince.chart, run).planets.Venus).resolve;
    run.state.Venus.tension = revived ? resolve : 12;
    // House I, in Aries here: Venus gives up 12 max Health and comes back.
    const scenario = getScenario("house-01-aries");
    run.encounter = beginNarrativeEncounter({ run, house: 1, scenarioId: scenario.scenarioId });
    const play = { ...context(prince), policy: { ...policy, narrative: () => ({ optionId: revived ? "revive" : "restore", selection: { chosen: "Venus" as const } }) } };
    const before = snapshot(run), steps: Step[] = [];
    const next = playEncounter(play, run, (step) => steps.push(step));
    const step = steps[0]!;
    if (step.kind !== "narrative") throw new Error("Expected a narrative choice");
    expect(step.tensionChange).toEqual({ created: 0, eased: revived ? 0 : 12, revivalRecovery: revived ? resolve - (resolve - 12) / 2 : 0, resolveGain: -12 });
    expect(step.revivals).toEqual(revived ? ["Venus"] : []);
    expect(capacity(prince, next) - capacity(prince, run)).toBe(step.tensionChange.eased + step.tensionChange.revivalRecovery + step.tensionChange.resolveGain);
    expect(snapshot(run)).toEqual(before);
  });
});
