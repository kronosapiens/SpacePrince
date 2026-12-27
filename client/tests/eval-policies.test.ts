import { describe, expect, it } from "vitest";
import { relationalActions, narrativeOptions, snapshot, type Policy, type PlayContext } from "@/eval/play";
import { forecast, lightPolicy, POLICIES, survivalPolicy } from "@/eval/policies";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { PLANETS } from "@/game/data";
import { beginRelationalEncounter } from "@/game/encounter";
import { eligibleNext } from "@/game/map-gen";
import { mulberry32 } from "@/game/rng";
import { beginRun, enterHouse, enterNode } from "@/game/run";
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
  const run: Run = { ...beginRun(2), mapsCompleted: 2 };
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
    // Each forecast samples a fresh Other on arrival.
    const others = new Set<string>();
    const recorder: Policy = {
      ...survivalPolicy,
      relational: (play, r, actions) => {
        const enc = r.encounter as RelationalEncounter;
        if (enc.turnIndex === 0) others.add(enc.opponentChart.id);
        return survivalPolicy.relational(play, r, actions);
      },
    };
    forecast(context(prince, recorder), run, relationalId);
    expect(others.size).toBeGreaterThan(1);
  });

  it("forecasts without touching the live run or the strategy's own stream", () => {
    const before = structuredClone(run);
    const play = context(prince, survivalPolicy);
    for (const id of nodeIds) forecast(play, run, id);
    survivalPolicy.route(context(prince, survivalPolicy), run, nodeIds);
    expect(run).toEqual(before);
    expect(play.rng()).toBe(mulberry32(1)());
  });

  it("values immediate Health over paid training, even when the training increases max Health", () => {
    const r = enterHouse(beginRun(2), prince.chart, 2);
    const offers = narrativeOptions(r, prince);
    expect(offers.map(({ id }) => id)).toEqual(["B", "E"]);
    for (const policy of [survivalPolicy, lightPolicy]) {
      expect(policy.narrative(context(prince, policy), r, offers)).toMatchObject({ optionId: "E", selection: {} });
    }
  });

  it("ranks relational actions by each strategy's criteria", () => {
    const run = beginRun(1);
    for (const p of PLANETS) run.state[p].tension = getEffectiveStatsFromPlacement(prince.chart.planets[p]).resolve - 6;
    const choose = (opponentSeed: number, policy: Policy) => {
      const encounter = beginRelationalEncounter({ run, opponentSeed, lifetimeRelationalEncounterCount: prince.numRelationalEncounters });
      const turn = { ...run, encounter };
      return policy.relational(context(prince, policy), turn, relationalActions(turn, prince.chart, encounter));
    };

    // Against Jupiter, Venus keeps all seven planets lit and earns 24 Light.
    // The Sun earns 72 Light at the cost of one planet.
    expect(choose(312, survivalPolicy)).toEqual({ planet: "Venus", verb: "Testimony" });
    expect(choose(312, lightPolicy)).toEqual({ planet: "Sun", verb: "Affliction" });

    // Against the Moon, every attack earns 36 Light. Venus keeps all seven lit.
    // Mars and Saturn tie for the most tension on the Other, losing one planet.
    expect(choose(23, lightPolicy)).toEqual({ planet: "Venus", verb: "Affliction" });
    const attack = choose(23, POLICIES.aggressive);
    expect(attack.verb).toBe("Affliction");
    expect(["Mars", "Saturn"]).toContain(attack.planet);
  });

  it("uses run gains when selecting planets for relational and house encounters", () => {
    const chooser = createStubPrince();
    const r = beginRun(7);
    for (const p of PLANETS) r.state[p].tension = getEffectiveStatsFromPlacement(chooser.chart.planets[p]).resolve;
    r.gains.Moon.resolve = 12;
    const relational = beginRelationalEncounter({ run: r, opponentSeed: 5, lifetimeRelationalEncounterCount: chooser.numRelationalEncounters });
    expect(relationalActions(r, chooser.chart, relational).map(a => a.planet)).toEqual(["Moon", "Moon"]);

    // Only the Moon can pay the Health cost, and the Light price is out of reach.
    const house = enterHouse(r, chooser.chart, 6);
    const offers = narrativeOptions(house, chooser);
    expect(offers.map(({ id }) => id)).toEqual(["A"]);
    expect(survivalPolicy.narrative(context(chooser, survivalPolicy), house, offers))
      .toMatchObject({ optionId: "A", selection: { chosen: "Moon" } });
    expect(snapshot(r).gains.Moon.resolve).toBe(12);
  });

  it("routes by forecasting each candidate's encounter", () => {
    const resolve = (p: PlanetName) => getEffectiveStatsFromPlacement(prince.chart.planets[p]).resolve;
    const at = (mapsCompleted: number, tension: (p: PlanetName) => number): Run => {
      const r = { ...beginRun(133), mapsCompleted };
      for (const p of PLANETS) r.state[p].tension = tension(p);
      return r;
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
    // A full chart survives every candidate. The house is safe, while
    // the first relational node offers the most Light in the forecast.
    expect(route(survivalPolicy, clean)).toBe("3C");
    expect(route(lightPolicy, clean)).toBe("2L");

    // Two scenes forecast alike; survival takes the one nearer the map's exit.
    const tied = beginRun(37);
    const play = context(prince, survivalPolicy);
    play.trial.gameSeed = 9;
    expect(forecast(play, tied, "2R")).toEqual(forecast(play, tied, "3C"));
    expect(survivalPolicy.route(play, tied, ["3C", "2R"])).toBe("3C");
  });
});
