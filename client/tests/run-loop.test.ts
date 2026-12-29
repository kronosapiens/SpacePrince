import { describe, expect, it } from "vitest";
import { beginRun, enterNode, isOver, newMapState, rolloverMap, isAtCrossing, FIRST_MAP_SEED, MAPS_PER_RUN } from "@/game/run";
import { houseSign, runChart } from "@/game/chart";
import { isCombusted } from "@/game/combust";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { relationalTurnRng, resolveTurn } from "@/game/turn";
import { beginRelationalEncounter, encounterRuler, rollOpponentTurns } from "@/game/encounter";
import { mulberry32 } from "@/game/rng";
import { unlockedPlanets } from "@/game/unlocks";
import { rollNodeContent, seedRuler } from "@/game/map-content";
import { eligibleNext, ROOT_NODE_ID, TERMINAL_NODE_ID } from "@/game/map-gen";
import { PLANETS } from "@/game/data";
import { getScenario } from "@/data/narrative-scenarios";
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
    const draws = Array.from({ length: 60 }, (_, roll) => rollNodeContent(() => roll / 60));
    expect(draws.filter((node) => node.kind === "narrative")).toHaveLength(24);
    expect(draws.filter((node) => node.kind === "relational")).toHaveLength(36);
  });

  it("a new map rolls only the encounter kind between the entry and The Crossing", () => {
    const map = newMapState(123);
    for (const node of map.graph.nodes) {
      if (node.id === ROOT_NODE_ID || node.id === TERMINAL_NODE_ID) {
        expect(map.rolledNodes[node.id]).toBeUndefined();
      } else {
        expect(map.rolledNodes[node.id]).toEqual({ kind: expect.stringMatching(/^(narrative|relational)$/) });
      }
    }
    expect(newMapState(123).rolledNodes).toEqual(map.rolledNodes);
  });

  it("opens on a fixed layout with four relational encounters and two optional houses", () => {
    const { graph, rolledNodes } = newMapState(FIRST_MAP_SEED);
    expect(graph.pattern).toEqual([1, 1, 1, 2, 1, 1, 1]);
    for (const id of ["2C", "3C", "5C", "6C"]) expect(rolledNodes[id]).toEqual({ kind: "relational" });
    for (const id of ["4L", "4R"]) expect(rolledNodes[id]).toEqual({ kind: "narrative" });
  });

  it("draws rulers from the unlocked roster, including every planet in that roster", () => {
    for (const count of [0, 1, 2, 4, 8, 16, 32]) {
      const roster = unlockedPlanets(count);
      const rulers = Array.from({ length: 100 }, (_, seed) => seedRuler(seed, roster));
      expect(new Set(rulers)).toEqual(new Set(roster));
    }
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
        const fortune = placement.fortunate ? 12 : 0;
        expect(stats).toEqual({
          resolve: base.resolve + buffs.resolve + health,
          testimony: base.testimony + buffs.testimony + healing + fortune,
          affliction: base.affliction + buffs.affliction + damage + fortune,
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
    enterNode({
      run: r, chart: prince.chart, nodeId, lifetimeRelationalEncounterCount: prince.numRelationalEncounters,
      encounterIdSeed,
    });

  it("draws and records the Other on arrival, replaying the same seed exactly", () => {
    const nodeId = nodeOf("relational");
    const draws = [0, 1, 2].map((seed) => enter(run, nodeId, seed));
    const rulers = draws.map((draw) => {
      const encounter = draw.encounter as RelationalEncounter;
      const ruler = encounterRuler(encounter);
      expect(draw.map.currentNodeId).toBe(nodeId);
      expect(draw.map.visitedNodeIds).toEqual([...run.map.visitedNodeIds, nodeId]);
      expect(draw.map.rolledNodes).toEqual({
        ...run.map.rolledNodes,
        [nodeId]: { kind: "relational", opponentSeed: expect.any(Number), ruler },
      });
      return ruler;
    });
    expect(new Set(rulers).size).toBeGreaterThan(1);
    expect(run.map.rolledNodes[nodeId]).toEqual({ kind: "relational" });
    expect(enter(run, nodeId, 1)).toEqual(draws[1]);
    expect(enter(run, nodeId)).toEqual(enter(run, nodeId));
  });

  it("draws a house on arrival and records the scene for its sign", () => {
    const nodeId = nodeOf("narrative");
    const houses = [0, 1, 2].map((seed) => {
      const draw = enter(run, nodeId, seed);
      const { house, scenarioId } = draw.encounter as NarrativeEncounter;
      expect(getScenario(scenarioId)).toMatchObject({ house, sign: houseSign(prince.chart, house) });
      expect(draw.encounter).not.toHaveProperty("fortunate");
      expect(draw.map.rolledNodes).toEqual({
        ...run.map.rolledNodes,
        [nodeId]: { kind: "narrative", house },
      });
      return house;
    });
    expect(new Set(houses).size).toBeGreaterThan(1);
    expect(run.map.rolledNodes[nodeId]).toEqual({ kind: "narrative" });
    expect(enter(run, nodeId, 1).map.rolledNodes[nodeId]).toEqual({ kind: "narrative", house: houses[1] });
  });

  it("rolls Fortune independently for the Other's fielded planets before choosing the opening move", () => {
    const entered = enterNode({
      run, chart: prince.chart, nodeId: nodeOf("relational"), lifetimeRelationalEncounterCount: 2, encounterIdSeed: 40,
    });
    const enc = entered.encounter as RelationalEncounter;
    expect(enc.fortunate).toEqual([]);
    expect(PLANETS.filter((p) => enc.opponentChart.planets[p].fortunate)).toEqual(["Mercury"]);
    // Venus keeps the better healer. Mercury draws first and Fortune lifts its Healing to a tie at 48.
    expect(encounterRuler(enc)).toBe("Venus");
    expect(enc.sequence[0]).toBe("Mercury");
  });

  it("rolls Fortune on relational entry for lit, unlocked player planets with their current stats", () => {
    const chart = prince.chart;
    const base = PLANETS.map((p) => chart.planets[p].base.luck);
    expect(base).toEqual([72, 96, 24, 48, 24, 72, 24]);
    const nodeId = nodeOf("relational");
    const visit = (r: Run, count: number, seed: number) =>
      enterNode({ run: r, chart, nodeId, lifetimeRelationalEncounterCount: count, encounterIdSeed: seed });
    // Entry 3 would favor all three. The Moon is dark and Venus is still locked.
    const wounded = structuredClone(run);
    wounded.state.Moon.tension = getEffectiveStatsFromPlacement(chart.planets.Moon).resolve;
    expect(visit(run, 2, 3).encounter).toMatchObject({ fortunate: ["Moon", "Mercury", "Venus"] });
    const entered = visit(wounded, 1, 3);
    expect(entered.encounter).toMatchObject({ fortunate: ["Mercury"] });
    expect(runChart(chart, entered).planets.Mercury.fortunate).toBe("relational");
    // The Moon draws 74 out of 360 on this arrival. A house gain changes its result.
    const trained = structuredClone(run);
    trained.gains.Moon.luck += 12;
    expect(visit(run, 0, 15).encounter).toMatchObject({ fortunate: [] });
    expect(visit(trained, 0, 15).encounter).toMatchObject({ fortunate: ["Moon"] });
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
    delete encounter.opponentChart.planets.Moon.fortunate;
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
