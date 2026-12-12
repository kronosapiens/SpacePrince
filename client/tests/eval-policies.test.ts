import { describe, expect, it } from "vitest";
import { relationalActions, narrativeOptions, snapshot, type Policy, type PlayContext } from "@/eval/play";
import { forecast, lightPolicy, POLICIES, survivalPolicy } from "@/eval/policies";
import { getScenario } from "@/data/narrative-scenarios";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { PLANETS } from "@/game/data";
import { beginRelationalEncounter, beginNarrativeEncounter } from "@/game/encounter";
import { eligibleNext } from "@/game/map-gen";
import { mulberry32 } from "@/game/rng";
import { beginRun, enterNode } from "@/game/run";
import { relationalTurnRng } from "@/game/turn";
import type { RelationalEncounter, PlanetName, Prince, Run } from "@/game/types";
import { createStubPrince } from "./fixtures";

const context = (prince: Prince, policy: Policy): PlayContext => ({
  trial: { chartSeed: 7, gameSeed: 2, strategy: "survival", strategySeed: 0 },
  prince, policy, rng: mulberry32(1), turnRng: relationalTurnRng,
});

describe("strategic policies", () => {
  const prince = createStubPrince();
  // Three candidates of both kinds, on a map whose relational encounters run three turns.
  const run: Run = { ...beginRun(prince.chart, 2, prince.numRelationalEncounters), mapsCompleted: 2 };
  const nodeIds = eligibleNext(run.map.graph, run.map.currentNodeId, run.map.visitedNodeIds);
  const relationalId = nodeIds.find((id) => run.map.rolledNodes[id]!.kind === "relational")!;

  it("forecasts routes from what the map shows, never the live arrival or turn draws", () => {
    const hidden: Run = { ...run, id: "run_other", seed: run.seed + 1 };
    const liveDraw = (r: Run) => {
      const entered = enterNode({ run: r, chart: prince.chart, nodeId: relationalId, lifetimeRelationalEncounterCount: prince.numRelationalEncounters });
      return relationalTurnRng(entered, entered.encounter as RelationalEncounter)();
    };
    expect(liveDraw(hidden)).not.toBe(liveDraw(run));
    for (const policy of [survivalPolicy, lightPolicy]) {
      const estimates = (r: Run) => nodeIds.map((id) => forecast(context(prince, policy), r, id));
      expect(estimates(hidden)).toEqual(estimates(run));
      expect(policy.route(context(prince, policy), hidden, nodeIds)).toBe(policy.route(context(prince, policy), run, nodeIds));
    }
    // Other's live opening keys on the visible opponent seed, so only sampled arrivals vary it.
    const openings = new Set<string>();
    const recorder: Policy = {
      ...survivalPolicy,
      relational: (play, r, actions) => {
        const enc = r.encounter as RelationalEncounter;
        if (enc.turnIndex === 0) openings.add(JSON.stringify([enc.necessity, enc.sequence[0], enc.opponentActions[0]]));
        return survivalPolicy.relational(play, r, actions);
      },
    };
    forecast(context(prince, recorder), run, relationalId);
    expect(openings.size).toBeGreaterThan(1);
  });

  it("forecasts without touching the live run or the strategy's own stream", () => {
    const before = structuredClone(run);
    const play = context(prince, survivalPolicy);
    for (const id of nodeIds) forecast(play, run, id);
    survivalPolicy.route(context(prince, survivalPolicy), run, nodeIds);
    expect(run).toEqual(before);
    expect(play.rng()).toBe(mulberry32(1)());
  });

  it("ranks narrative choices by each strategy's criteria", () => {
    const chooser = createStubPrince({ seed: 3 });
    chooser.chart.ascendantSign = "Cancer";
    for (const p of PLANETS) chooser.chart.planets[p].sign = "Aries";
    // House VI, in Sagittarius here: take the tension for Damage, or expend Light to be spared it.
    const scenario = getScenario("house-06-sagittarius");
    const scene = (state: (r: Run) => void): Run => {
      const r = { ...beginRun(chooser.chart, 1, chooser.numRelationalEncounters), light: 120 };
      for (const p of PLANETS) r.state[p].tension = 0;
      state(r);
      return { ...r, encounter: beginNarrativeEncounter({ run: r, house: scenario.house, scenarioId: scenario.scenarioId }) };
    };
    const choose = (policy: Policy, r: Run) =>
      policy.narrative(context(chooser, policy), r, narrativeOptions(r, chooser, scenario));

    const fresh = scene(() => {});
    expect(choose(survivalPolicy, fresh)).toMatchObject({ optionId: "spare" });
    expect(choose(lightPolicy, fresh)).toMatchObject({ optionId: "take" });

    // Saturn is the last lit planet, and taking the tension would combust it.
    const lastLight = scene((r) => {
      for (const p of PLANETS) r.state[p].tension = getEffectiveStatsFromPlacement(chooser.chart.planets[p]).resolve;
      r.state.Saturn.tension -= 12;
    });
    expect(choose(lightPolicy, lastLight)).toEqual({ optionId: "spare", selection: {} });
  });

  it("ranks relational actions by each strategy's criteria", () => {
    // Every planet sits 6 short of combusting, against a testifying Venus. Venus
    // afflicting keeps all seven lit (28 Light). Sun and Moon afflicting gain the
    // most (84) but combust a planet without ending the run; the Sun leaves more capacity.
    const r = beginRun(prince.chart, 1, prince.numRelationalEncounters);
    for (const p of PLANETS) r.state[p].tension = getEffectiveStatsFromPlacement(prince.chart.planets[p]).resolve - 6;
    const encounter = beginRelationalEncounter({ run: r, opponentSeed: 282, lifetimeRelationalEncounterCount: prince.numRelationalEncounters });
    // Fix the tactical state independently of encounter-opening tuning.
    const otherTension = { Moon: 24, Mercury: 18, Venus: 24, Sun: 12, Mars: 12, Jupiter: 36, Saturn: 12 };
    for (const p of PLANETS) encounter.opponentState[p].tension = otherTension[p];
    encounter.sequence = ["Venus"];
    encounter.opponentActions = ["Testimony"];
    const turn: Run = { ...r, encounter };
    const choose = (policy: Policy) => policy.relational(context(prince, policy), turn, relationalActions(turn, prince.chart, encounter));
    expect(choose(survivalPolicy)).toEqual({ planet: "Venus", verb: "Affliction" });
    expect(choose(lightPolicy)).toEqual({ planet: "Sun", verb: "Affliction" });

    // Against an afflicting Sun, Mars and Saturn afflicting earn the same 112
    // Light: Mars keeps all seven lit, Saturn leaves more capacity but loses a
    // planet. Light ranks lit planets before capacity.
    const even = beginRun(prince.chart, 14, prince.numRelationalEncounters);
    const tensions = { Moon: 24, Mercury: 42, Venus: 36, Sun: 42, Mars: 18, Jupiter: 42, Saturn: 90 };
    for (const p of PLANETS) even.state[p].tension = tensions[p];
    const evenEncounter = beginRelationalEncounter({ run: even, opponentSeed: 563, lifetimeRelationalEncounterCount: prince.numRelationalEncounters });
    const evenOtherTension = { Moon: 18, Mercury: 6, Venus: 24, Sun: 12, Mars: 12, Jupiter: 6, Saturn: 24 };
    for (const p of PLANETS) evenEncounter.opponentState[p].tension = evenOtherTension[p];
    expect([evenEncounter.sequence[0], evenEncounter.opponentActions[0]]).toEqual(["Sun", "Affliction"]);
    const evenTurn: Run = { ...even, encounter: evenEncounter };
    expect(lightPolicy.relational(context(prince, lightPolicy), evenTurn, relationalActions(evenTurn, prince.chart, evenEncounter)))
      .toEqual({ planet: "Mars", verb: "Affliction" });

    // Aggressive play sends Damage with the planet that leaves the Other the most
    // tension: Mars, 208 in all against the Sun's 180.
    const { aggressive } = POLICIES;
    expect(aggressive.relational(context(prince, aggressive), evenTurn, relationalActions(evenTurn, prince.chart, evenEncounter)))
      .toEqual({ planet: "Mars", verb: "Affliction" });
  });

  it("uses run gains when selecting planets and valuing narrative growth", () => {
    const chooser = createStubPrince();
    chooser.chart.ascendantSign = "Aquarius"; // House XII holds Capricorn
    for (const p of PLANETS) chooser.chart.planets[p].sign = "Aries";
    Object.assign(chooser.chart.planets.Saturn, { sign: "Capricorn", dignity: "Domicile" });
    const r = beginRun(chooser.chart, 1, chooser.numRelationalEncounters);
    for (const p of PLANETS) r.state[p].tension = getEffectiveStatsFromPlacement(chooser.chart.planets[p]).resolve;
    r.gains.Moon.resolve = 12;
    const relational = beginRelationalEncounter({ run: r, opponentSeed: 5, lifetimeRelationalEncounterCount: chooser.numRelationalEncounters });
    expect(relationalActions(r, chooser.chart, relational).map(a => a.planet)).toEqual(["Moon", "Moon"]);

    // Saturn in the house eases its terms to 12 tension for 12 max Health, so the
    // Moon keeps what it has; sparing it would cost the Light.
    const scenario = getScenario("house-12-capricorn");
    r.light = 48;
    r.encounter = beginNarrativeEncounter({ run: r, house: 12, scenarioId: scenario.scenarioId });
    const play = { ...context(chooser, survivalPolicy), rng: () => 0.99 };
    expect(survivalPolicy.narrative(play, r, narrativeOptions(r, chooser, scenario))).toEqual({ optionId: "take", selection: { chosen: "Moon" } });
    expect(snapshot(r).gains.Moon.resolve).toBe(12);
  });

  it("routes by forecasting each candidate's encounter", () => {
    // Every house on the map is the Fourth, an angle: it brings a planet back or lets you leave.
    const useHome = (r: Run): Run => {
      for (const [id, content] of Object.entries(r.map.rolledNodes)) {
        if (content.kind === "narrative") r.map.rolledNodes[id] = { kind: "narrative", house: 4 };
      }
      return r;
    };
    const resolve = (p: PlanetName) => getEffectiveStatsFromPlacement(prince.chart.planets[p]).resolve;
    const at = (mapsCompleted: number, tension: (p: PlanetName) => number): Run => {
      const r = { ...beginRun(prince.chart, 133, prince.numRelationalEncounters), mapsCompleted };
      for (const p of PLANETS) r.state[p].tension = tension(p);
      return useHome(r);
    };
    const clean = at(0, () => 0);
    const ids = eligibleNext(clean.map.graph, clean.map.currentNodeId, clean.map.visitedNodeIds);
    expect(ids.map((id) => clean.map.rolledNodes[id]!.kind)).toEqual(["relational", "relational", "narrative"]);
    const route = (policy: Policy, r: Run) => policy.route(context(prince, policy), r, ids);

    // Only the Moon is lit, one point from combusting: the three-turn relational encounters
    // usually end the run, the scene never does.
    const spent = at(2, (p) => resolve(p) - (p === "Moon" ? 1 : 0));
    expect(route(survivalPolicy, spent)).toBe("3C");
    expect(route(lightPolicy, spent)).toBe("3C");
    // With no tension every candidate is survived. The house changes nothing,
    // which survival prefers; it generates no Light, so Light takes the
    // Mars-ruled encounter at 2R.
    expect(route(survivalPolicy, clean)).toBe("3C");
    expect(route(lightPolicy, clean)).toBe("2R");

    // Two scenes forecast alike; survival takes the one nearer the map's exit.
    const tied = useHome(beginRun(prince.chart, 61, prince.numRelationalEncounters));
    const estimate = (id: string) => forecast(context(prince, survivalPolicy), tied, id);
    expect(estimate("2R")).toEqual(estimate("3C"));
    expect(survivalPolicy.route(context(prince, survivalPolicy), tied, ["3C", "2R"])).toBe("3C");
  });
});
