import { describe, expect, it } from "vitest";
import { beginRun, enterNode, isOver, newMapState, rolloverMap, isAtCrossing, FIRST_MAP_SEED, MAPS_PER_RUN } from "@/game/run";
import { houseSign, runChart } from "@/game/chart";
import { isCombusted } from "@/game/combust";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { relationalTurnRng, resolveTurn } from "@/game/turn";
import { beginRelationalEncounter, encounterRuler, rollOpponentTurns } from "@/game/encounter";
import { hashString, mulberry32 } from "@/game/rng";
import { unlockedPlanets } from "@/game/unlocks";
import { nodeRuler, rollNodeContent, seedRuler } from "@/game/map-content";
import { eligibleNext, ROOT_NODE_ID, TERMINAL_NODE_ID } from "@/game/map-gen";
import { PLANETS } from "@/game/data";
import { getScenario, pickScenario } from "@/data/narrative-scenarios";
import type { RelationalEncounter, NarrativeEncounter, NodeContent, Run, PlanetName } from "@/game/types";
import { createStubPrince } from "./fixtures";

describe("Run loop integration", () => {
  it("resolves a relational encounter and persists run state across turns", () => {
    const prince = createStubPrince({ seed: 7 });
    const run = beginRun(42);
    const enc = beginRelationalEncounter({
      run,
      opponentSeed: 99,
      lifetimeRelationalEncounterCount: prince.numRelationalEncounters,
    });
    let r: Run = { ...run, encounter: enc };
    const rng = mulberry32(123);
    let safety = 0;
    while (r.encounter && r.encounter.kind === "relational" && !r.encounter.resolved && safety++ < 30) {
      const playerPlanet = (unlockedPlanets(prince.numRelationalEncounters).filter(
        (p) => !isCombusted(prince.chart.planets[p], r.state[p]),
      )[0] ?? "Sun") as PlanetName;
      const result = resolveTurn(r, prince.chart, playerPlanet, "Affliction", rng);
      if (!result) break;
      r = result.run;
    }
    expect(r.encounter).not.toBeNull();
    expect((r.encounter as any).resolved).toBe(true);
  });

  it("gives ordinary nodes 24 chances in 60 of a house and 36 of a relational encounter", () => {
    const draws = Array.from({ length: 60 }, (_, roll) => rollNodeContent({ rng: () => roll / 60 }));
    expect(draws.filter((node) => node.kind === "narrative")).toHaveLength(24);
    expect(draws.filter((node) => node.kind === "relational")).toHaveLength(36);
  });

  it("a new map pre-rolls encounters only between the entry and The Crossing", () => {
    const map = newMapState(123);
    for (const node of map.graph.nodes) {
      if (node.id === ROOT_NODE_ID || node.id === TERMINAL_NODE_ID) {
        expect(map.rolledNodes[node.id]).toBeUndefined();
      } else {
        expect(map.rolledNodes[node.id]).toBeDefined();
      }
    }
    expect(newMapState(123).rolledNodes).toEqual(map.rolledNodes);
  });

  it("the first map puts the Moon, Mercury and Venus on every route to The Crossing", () => {
    const { graph, rolledNodes } = newMapState(FIRST_MAP_SEED);
    expect(graph.pattern).toEqual([1, 1, 1, 2, 2, 1, 1]);
    // Encounter n starts with n relational encounters completed; house scenes do not count.
    expect(["2C", "3C", "6C"].map((id, completed) => {
      const content = rolledNodes[id]!;
      return content.kind === "relational" && seedRuler(content.opponentSeed, unlockedPlanets(completed));
    })).toEqual(["Moon", "Mercury", "Venus"]);
    expect(["4L", "4R", "5L", "5R"].map((id) => {
      const content = rolledNodes[id]!;
      return content.kind === "narrative" && content.house;
    })).toEqual([3, 5, 10, 7]);
  });

  it("gives every seed an unlocked ruler, which an unlock changes only to the newly unlocked planet", () => {
    const ladder = [0, 1, 2, 4, 8, 16, 32].map((count) => unlockedPlanets(count));
    for (let seed = 0; seed < 500; seed++) {
      const rulers = ladder.map((unlocked) => seedRuler(seed, unlocked));
      rulers.forEach((ruler, step) => {
        expect(ladder[step]).toContain(ruler);
        if (step > 0 && ruler !== rulers[step - 1]) expect(ruler).toBe(ladder[step]!.at(-1));
      });
    }
  });

  it("meets an Other whose ruler is the one the map showed for the node", () => {
    for (const count of [0, 1, 2, 4, 8, 16, 32]) {
      const prince = createStubPrince({ numRelationalEncounters: count });
      const run = beginRun(1_000 + count);
      const relationalNodes = Object.entries(run.map.rolledNodes).filter(([, content]) => content.kind === "relational");
      expect(relationalNodes.length).toBeGreaterThan(0);
      for (const [nodeId, content] of relationalNodes) {
        if (content.kind !== "relational") continue;
        const entered = enterNode({ run, chart: prince.chart, nodeId, lifetimeRelationalEncounterCount: count });
        expect(encounterRuler(entered.encounter as RelationalEncounter)).toBe(nodeRuler(content, unlockedPlanets(count)));
      }
    }
  });

  it("keeps the ruler a node started under after a later unlock", () => {
    const atEntry = unlockedPlanets(0);
    // A seed whose ruler differs between the planets unlocked at entry and all seven.
    const opponentSeed = Array.from({ length: 20 }, (_, seed) => seed).find(
      (seed) => seedRuler(seed, atEntry) !== seedRuler(seed, PLANETS),
    )!;
    const prince = createStubPrince({ numRelationalEncounters: 0 });
    const run = beginRun(42);
    const nodeId = Object.keys(run.map.rolledNodes)[0]!;
    run.map.rolledNodes[nodeId] = { kind: "relational", opponentSeed };
    const entered = enterNode({ run, chart: prince.chart, nodeId, lifetimeRelationalEncounterCount: 0 });
    const content = entered.map.rolledNodes[nodeId]!;
    if (content.kind !== "relational") throw new Error("Expected relational");
    expect(nodeRuler(content, PLANETS)).toBe(seedRuler(opponentSeed, atEntry));
  });

  it("eligibleNext returns 1-edge neighbors at layer ≥ current, never backward", () => {
    const run = beginRun(17);
    const startId = run.map.currentNodeId;
    const startLayer = run.map.graph.nodes.find((n) => n.id === startId)!.layer;
    const next = eligibleNext(run.map.graph, startId, run.map.visitedNodeIds);
    expect(next.length).toBeGreaterThan(0);
    for (const id of next) {
      const node = run.map.graph.nodes.find((n) => n.id === id)!;
      expect(node.layer).toBeGreaterThanOrEqual(startLayer);
    }
  });

  it("eligibleNext excludes already-visited neighbors", () => {
    const run = beginRun(17);
    const startId = run.map.currentNodeId;
    const firstNeighbor = eligibleNext(run.map.graph, startId, [])[0]!;
    // After "visiting" firstNeighbor, calling eligibleNext from it with a
    // visited list containing the start should not propose stepping back.
    const next = eligibleNext(run.map.graph, firstNeighbor, [startId, firstNeighbor]);
    expect(next).not.toContain(startId);
    expect(next).not.toContain(firstNeighbor);
  });

  it("relational length equals the map number; the opponent fields the player's tier (mirror)", () => {
    const run = beginRun(42);
    const begin = (lifetimeRelationalEncounterCount: number, mapsCompleted = 0) =>
      beginRelationalEncounter({
        run: { ...run, mapsCompleted },
        opponentSeed: 99,
        lifetimeRelationalEncounterCount,
      });

    // Length = mapsCompleted + 1 regardless of unlock tier (MECHANICS §11.1).
    for (const count of [0, 1, 2, 64]) {
      expect(begin(count).sequence).toHaveLength(1);
      expect(begin(count).opponentActions).toHaveLength(1);
    }
    for (const maps of [1, 3, MAPS_PER_RUN - 1]) {
      expect(begin(64, maps).sequence).toHaveLength(maps + 1);
      expect(begin(64, maps).opponentActions).toHaveLength(maps + 1);
    }
    // Mirrored roster: a tier-1 opponent fields only the Moon, sent on repeat.
    expect(begin(0).roster).toEqual(["Moon"]);
    expect(new Set(begin(0).sequence)).toEqual(new Set(["Moon"]));
    // Tier-2 fields Moon + Mercury.
    expect(begin(1).roster).toEqual(["Moon", "Mercury"]);
  });

  it("gives each Other half Health and draws the opening move with the current map's bonuses", () => {
    const run = beginRun(42);
    const baseHealth = { Moon: 24, Mercury: 48, Venus: 48, Sun: 48, Mars: 36, Jupiter: 60, Saturn: 60 };
    const bonuses = [
      [0, 0, 0], [12, 12, 0], [24, 12, 0], [36, 24, 0],
      [48, 24, 0], [60, 36, 0], [72, 36, 12],
    ] as const;
    for (const [mapsCompleted, [health, healing, damage]] of bonuses.entries()) {
      const encounter = beginRelationalEncounter({
        run: { ...run, mapsCompleted }, opponentSeed: 99, lifetimeRelationalEncounterCount: 32, encounterIdSeed: 13,
      });
      const { opponentChart, opponentState, roster } = encounter;
      for (const planet of roster) {
        const placement = opponentChart.planets[planet];
        const { base, buffs } = placement;
        expect(base.resolve).toBe(baseHealth[planet]);
        const stats = getEffectiveStatsFromPlacement(placement);
        expect(stats).toEqual({
          resolve: base.resolve + buffs.resolve + health,
          testimony: base.testimony + buffs.testimony + healing,
          affliction: base.affliction + buffs.affliction + damage,
          luck: base.luck + buffs.luck,
        });
        expect(opponentState[planet].tension).toBe(stats.resolve / 2);
      }
      expect(encounter).toMatchObject(rollOpponentTurns(opponentChart, opponentState, roster, mulberry32(13), mapsCompleted + 1));
    }
  });

  it("a run ends by completion when the seventh map is finished", () => {
    const prince = createStubPrince({ seed: 3 });
    let r = beginRun(9);
    // Six rollovers: each archives the current map and begins a fresh one,
    // never ending the run.
    for (let i = 0; i < MAPS_PER_RUN - 1; i++) {
      r = rolloverMap(r, 100 + i);
      expect(isOver(r, prince.chart, prince.numRelationalEncounters)).toBe(false);
      expect(r.events).toHaveLength(i + 1);
      expect(r.mapsCompleted).toBe(i + 1);
    }
    // On the seventh map now (events hold six). Completing it ends the run by
    // completion: the final map stays current and is NOT archived.
    const finalMap = r.map;
    r = rolloverMap(r, 999);
    expect(isOver(r, prince.chart, prince.numRelationalEncounters)).toBe(true);
    expect(r.mapsCompleted).toBe(MAPS_PER_RUN);
    expect(r.events).toHaveLength(MAPS_PER_RUN - 1);
    expect(r.map).toBe(finalMap);
    // The archive and current map together hold all seven maps.
    expect([...r.events.map((e) => e.map), r.map]).toHaveLength(MAPS_PER_RUN);
  });

  it("isOver true iff every fielded player planet is combusted", () => {
    const prince = createStubPrince({ seed: 13 });
    const run = beginRun(1);
    expect(isOver(run, prince.chart, prince.numRelationalEncounters)).toBe(false);
    const dead = { ...run, state: { ...run.state } };
    for (const p of PLANETS) {
      dead.state[p] = { tension: getEffectiveStatsFromPlacement(prince.chart.planets[p]).resolve };
    }
    expect(isOver(dead, prince.chart, prince.numRelationalEncounters)).toBe(true);
  });
});

describe("Shared run transitions", () => {
  const prince = createStubPrince();
  const run = beginRun(42);
  const nodeOf = (kind: NodeContent["kind"]) =>
    Object.keys(run.map.rolledNodes).find((id) => run.map.rolledNodes[id]!.kind === kind)!;
  const enter = (r: Run, nodeId: string, encounterIdSeed?: number) =>
    enterNode({ run: r, chart: prince.chart, nodeId, lifetimeRelationalEncounterCount: prince.numRelationalEncounters, encounterIdSeed });

  it("entering a node marks it visited and retains deterministic default draws", () => {
    const relationalId = nodeOf("relational");
    const { opponentSeed } = run.map.rolledNodes[relationalId] as { opponentSeed: number };
    const relational = enter(run, relationalId);
    expect(relational.map.currentNodeId).toBe(relationalId);
    expect(relational.map.visitedNodeIds).toEqual([...run.map.visitedNodeIds, relationalId]);
    expect(relational.encounter).toEqual({
      ...beginRelationalEncounter({ run, opponentSeed, lifetimeRelationalEncounterCount: prince.numRelationalEncounters }),
      fortunate: ["Saturn"],
    });

    // Check every narrative node of a few runs against its actual house sign.
    for (const r of [42, 43, 44].map((seed) => beginRun(seed))) {
      for (const [nodeId, content] of Object.entries(r.map.rolledNodes)) {
        if (content.kind !== "narrative") continue;
        const { house } = content;
        const { scenarioId } = pickScenario(house, houseSign(prince.chart, house), [], mulberry32(hashString(`${r.id}_${house}_${nodeId}`)));
        const narrative = enter(r, nodeId);
        expect(narrative.encounter).toMatchObject({ kind: "narrative", house, scenarioId });
        expect(narrative.seenScenarioIds).toEqual([scenarioId]);
      }
    }
  });

  it("entry seeds vary openings independently of map content and later-turn draws", () => {
    const before = structuredClone(run);
    // Forecasts and deterministic callers can supply the same opening independently of run identity.
    const other: Run = { ...run, id: "run_other", seed: run.seed + 1 };
    const relationalId = nodeOf("relational");
    const draws = Array.from({ length: 8 }, (_, seed) => enter(run, relationalId, seed));
    const encounters = draws.map((draw) => draw.encounter as RelationalEncounter);
    for (const draw of draws) {
      // Entry leaves every node as rolled, except that the entered node records its ruler.
      expect(draw.map.rolledNodes).toEqual({
        ...run.map.rolledNodes,
        [relationalId]: { ...run.map.rolledNodes[relationalId], ruler: encounterRuler(encounters[0]!) },
      });
      expect(draw.map.graph).toEqual(run.map.graph);
      expect(draw.map.seed).toBe(run.map.seed);
      expect((draw.encounter as RelationalEncounter).opponentChart).toEqual(encounters[0]!.opponentChart);
    }
    expect(new Set(encounters.map((enc) => `${enc.sequence[0]}_${enc.opponentActions[0]}`)).size).toBeGreaterThan(1);
    expect(enter(run, relationalId, 7)).toEqual(draws[7]);
    expect({ ...enter(other, relationalId, 7).encounter, id: encounters[7]!.id }).toEqual(encounters[7]);
    const laterDraws = encounters.map((enc) => {
      const rng = relationalTurnRng(run, { ...enc, turnIndex: 1 });
      return [rng(), rng(), rng()];
    });
    expect(laterDraws.every((values) => JSON.stringify(values) === JSON.stringify(laterDraws[0]))).toBe(true);

    // A house meets the one scene for its sign, whatever the entry seed or history.
    const narrativeId = nodeOf("narrative");
    const scenarios = (r: Run) => [0, 1, 2, 3].map(
      (seed) => (enter(r, narrativeId, seed).encounter as NarrativeEncounter).scenarioId,
    );
    const [scenarioId] = scenarios(run);
    expect(scenarios(run)).toEqual(Array(4).fill(scenarioId));
    expect(scenarios({ ...other, seenScenarioIds: [scenarioId!] })).toEqual(scenarios(run));
    const next = enter(run, narrativeId, 0);
    const encounter = next.encounter as NarrativeEncounter;
    expect(getScenario(encounter.scenarioId)).toMatchObject({
      house: encounter.house, sign: houseSign(prince.chart, encounter.house),
    });
    expect(next.state).toEqual(run.state);
    expect(next.map.rolledNodes).toEqual(run.map.rolledNodes);
    expect(run).toEqual(before);
  });

  it("rolls Fortune at both kinds of encounter for lit, unlocked player planets with their current stats", () => {
    const chart = prince.chart;
    const base = PLANETS.map((p) => chart.planets[p].base.luck);
    expect(base).toEqual([72, 96, 24, 48, 24, 72, 24]);
    const visit = (r: Run, nodeId: string, count: number, seed: number) =>
      enterNode({ run: r, chart, nodeId, lifetimeRelationalEncounterCount: count, encounterIdSeed: seed });
    // Entry 3 would favor all three. The Moon is dark and Venus is still locked.
    const wounded = structuredClone(run);
    wounded.state.Moon.tension = getEffectiveStatsFromPlacement(chart.planets.Moon).resolve;
    for (const kind of ["relational", "narrative"] as const) {
      const id = nodeOf(kind);
      expect(visit(run, id, 2, 3).encounter?.fortunate).toEqual(["Moon", "Mercury", "Venus"]);
      const entered = visit(wounded, id, 1, 3);
      expect(entered.encounter?.fortunate).toEqual(["Mercury"]);
      expect(runChart(chart, entered).planets.Mercury.fortunate).toBe(kind);
    }
    // The Moon draws 74 out of 360 on this arrival. A house gain changes its result.
    const trained = structuredClone(run);
    trained.gains.Moon.luck += 12;
    expect(visit(run, nodeOf("relational"), 0, 15).encounter?.fortunate).toEqual([]);
    expect(visit(trained, nodeOf("relational"), 0, 15).encounter?.fortunate).toEqual(["Moon"]);
  });

  it("a relational encounter ends on its last turn, or on the turn its run ends, and records its outcome on the map", () => {
    const entered = enter({ ...run, mapsCompleted: 1 }, nodeOf("relational"));
    const turn = (r: Run) =>
      resolveTurn(r, prince.chart, "Moon", "Testimony", relationalTurnRng(r, r.encounter as RelationalEncounter))!;
    const first = turn(entered);
    expect(first.encounterEnded).toBe(false);
    expect(first.run.map.outcomes).toEqual({});
    const last = turn(first.run);
    expect(last.encounterEnded).toBe(true);
    expect(last.run.map.outcomes[entered.map.currentNodeId]).toMatchObject({
      kind: "relational",
      summary: `Encounter · ${last.encounter.opponentChart.name}`,
    });

    // Every planet but the Moon is out, and the first blow takes the Moon too.
    const enc = entered.encounter as RelationalEncounter;
    const nearlySpent: Run = {
      ...entered,
      state: Object.fromEntries(PLANETS.map((p) => [p, {
        ...entered.state[p],
        tension: getEffectiveStatsFromPlacement(prince.chart.planets[p]).resolve - (p === "Moon" ? 1 : 0),
      }])) as Run["state"],
      encounter: { ...enc, opponentActions: enc.opponentActions.map((a, i) => (i === 0 ? "Affliction" : a)) },
    };
    const fatal = turn(nearlySpent);
    expect(fatal.runEnded).toBe(true);
    expect(fatal.encounter).toMatchObject({ turnIndex: 1, resolved: true });
    expect(fatal.run.map.outcomes[entered.map.currentNodeId]).toMatchObject({ kind: "relational", combusts: ["Moon"] });
  });

  it("starts the player full and preserves remaining Health on relational entry", () => {
    const nodeId = nodeOf("relational");
    const fresh = enter(run, nodeId);
    for (const p of PLANETS) expect(fresh.state[p].tension).toBe(0);
    const wounded = structuredClone(run);
    for (const p of PLANETS) {
      const max = getEffectiveStatsFromPlacement(prince.chart.planets[p]).resolve;
      wounded.state[p].tension = p === "Moon" ? max - 1 : max;
    }
    const before = structuredClone(wounded.state);
    const entered = enter(wounded, nodeId);
    expect(entered.state).toEqual(before);
    expect(entered.encounter).toMatchObject({ kind: "relational", resolved: false, turnIndex: 0 });
    expect(entered.map.outcomes[nodeId]).toBeUndefined();
  });

  it("records propagated and direct losses across turns, excluding planets already dark", () => {
    const chart = structuredClone(prince.chart);
    chart.planets.Moon.sign = "Aries";
    chart.planets.Mercury.sign = "Aries";
    const wounded = { ...beginRun(42), mapsCompleted: 1 };
    wounded.state.Moon.tension = getEffectiveStatsFromPlacement(chart.planets.Moon).resolve - 12;
    wounded.state.Mercury.tension = getEffectiveStatsFromPlacement(chart.planets.Mercury).resolve - 24;
    wounded.state.Venus.tension = getEffectiveStatsFromPlacement(chart.planets.Venus).resolve;
    const nodeId = nodeOf("relational");
    let current = enterNode({ run: wounded, chart, nodeId, lifetimeRelationalEncounterCount: 2 });
    const encounter = current.encounter as RelationalEncounter;
    encounter.sequence[0] = "Moon";
    encounter.opponentActions[0] = "Affliction";
    encounter.opponentChart.planets.Moon.base.affliction = 12;
    encounter.opponentChart.planets.Moon.buffs.affliction = 0;
    let light = 0;
    for (let turn = 0; turn < 2; turn++) {
      const result = resolveTurn(current, chart, "Mercury", "Testimony", () => 0)!;
      current = result.run;
      light += result.log.lightGain;
    }
    expect(current.encounter).toMatchObject({ resolved: true, turnIndex: 2 });
    expect(current.map.outcomes[nodeId]).toMatchObject({ lightDelta: light, combusts: ["Mercury", "Moon"] });
  });

  it("visits The Crossing without starting an encounter, even on a map with old terminal content", () => {
    const legacy = structuredClone(run);
    legacy.map.rolledNodes[TERMINAL_NODE_ID] = { kind: "relational", opponentSeed: 99 };
    for (const before of [run, legacy]) {
      const arrived = enter(before, TERMINAL_NODE_ID);
      expect(arrived).toEqual({
        ...before,
        map: { ...before.map, currentNodeId: TERMINAL_NODE_ID, visitedNodeIds: [...before.map.visitedNodeIds, TERMINAL_NODE_ID] },
      });
      expect(isAtCrossing(arrived, prince.chart, prince.numRelationalEncounters)).toBe(true);
    }
  });

  it("lets a saved terminal encounter finish before The Crossing and excludes ended runs", () => {
    const atExit = enter(run, TERMINAL_NODE_ID);
    const spent: Run = { ...atExit, state: { ...atExit.state } };
    for (const p of PLANETS) spent.state[p] = { tension: getEffectiveStatsFromPlacement(prince.chart.planets[p]).resolve };
    const atCrossing = (r: Run) => isAtCrossing(r, prince.chart, prince.numRelationalEncounters);
    expect(atCrossing(run)).toBe(false);
    expect(atCrossing({ ...atExit, encounter: enter(run, nodeOf("relational")).encounter })).toBe(false);
    expect(atCrossing(atExit)).toBe(true);
    expect(atCrossing(spent)).toBe(false);
    expect(atCrossing({ ...atExit, mapsCompleted: MAPS_PER_RUN })).toBe(false);
  });
});
