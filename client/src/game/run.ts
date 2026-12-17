import { pickScenario } from "@/data/narrative-scenarios";
import { blankGains, blankSideState, houseSign, runChart } from "./chart";
import { isCombusted, newlyCombusted } from "./combust";
import { beginRelationalEncounter, beginNarrativeEncounter, encounterRuler } from "./encounter";
import { applyNecessity } from "./necessity";
import { rollNodeContent } from "./map-content";
import { buildMapGraph, ROOT_NODE_ID, TERMINAL_NODE_ID } from "./map-gen";
import { hashString, mulberry32, randomSeed } from "./rng";
import { unlockedPlanets } from "./unlocks";
import type { Chart, MapState, NodeContent, Run } from "./types";

/** A run spans up to seven maps; the seventh's completion ends it (MECHANICS §11). */
export const MAPS_PER_RUN = 7;

export function newMapState(seed: number): MapState {
  const graph = buildMapGraph(seed);
  // Every encounter's content is fixed at map creation, seeded on (map seed, node
  // id). Onchain the map seed itself is a VRF draw at creation — a map is
  // unknowable until it exists, then fully derivable, and the client renders
  // all of it (no fog of war). The entry and The Crossing have fixed roles.
  const rolledNodes: Record<string, NodeContent> = {};
  for (const node of graph.nodes) {
    if (node.id === ROOT_NODE_ID || node.id === TERMINAL_NODE_ID) continue;
    rolledNodes[node.id] = rollNodeContent({ rng: mulberry32(hashString(`${seed}_${node.id}`)) });
  }
  return {
    id: `map_${seed}`,
    seed,
    graph,
    currentNodeId: ROOT_NODE_ID,
    visitedNodeIds: [ROOT_NODE_ID],
    rolledNodes,
    outcomes: {},
  };
}

/** The seed of the map every Prince's first run opens on (MAP.md §4). Found by
 *  search, so it holds only for this generator: three relational encounters on
 *  the central nodes every route passes, narrative encounters on the two pairs between. */
export const FIRST_MAP_SEED = 127977;

export function beginRun(seed = randomSeed(), mapSeed = Math.floor(mulberry32(seed)() * 2 ** 31)): Run {
  return {
    id: `run_${seed}`,
    seed,
    state: blankSideState(),
    light: 0,
    gains: blankGains(),
    map: newMapState(mapSeed),
    mapsCompleted: 0,
    encounter: null,
    seenScenarioIds: [],
    events: [],
  };
}

export interface EnterNodeInput {
  run: Run;
  chart: Chart;
  nodeId: string;
  lifetimeRelationalEncounterCount: number;
  devUnlockAll?: boolean;
  /** Entry randomness for the narrative scene or relational opening and Necessity.
   *  Live entry samples this in the store; forecasts and tests inject a seed.
   *  Omission retains deterministic evaluation. Map content does not depend on it. */
  encounterIdSeed?: number;
}

/** Visit a node. Only encounters draw randomness on entry.
 *  The node's kind, house and Other do not depend on that randomness, and a
 *  relational node records the ruler it starts under; narrative selection draws
 *  from the matching house/sign's unseen pool and joins the no-repeat history. */
export function enterNode(input: EnterNodeInput): Run {
  const { run, chart, nodeId, lifetimeRelationalEncounterCount, devUnlockAll, encounterIdSeed } = input;
  const entered: Run = {
    ...run,
    map: { ...run.map, currentNodeId: nodeId, visitedNodeIds: [...run.map.visitedNodeIds, nodeId] },
    encounter: null,
  };
  // Older maps may have rolled an encounter at the exit.
  if (nodeId === TERMINAL_NODE_ID) return entered;
  const content = run.map.rolledNodes[nodeId];
  if (!content) throw new Error(`Node ${nodeId} has no content`);
  if (content.kind === "relational") {
    const encounter = beginRelationalEncounter({
      run: entered,
      opponentSeed: content.opponentSeed,
      lifetimeRelationalEncounterCount,
      devUnlockAll,
      encounterIdSeed,
    });
    const playerChart = runChart(chart, entered);
    const opening = applyNecessity(
      playerChart, entered.state, encounter.roster,
      mulberry32(hashString(`${encounterIdSeed ?? run.id}_${run.map.seed}_${nodeId}_player_necessity`)),
    );
    const wiped = encounter.roster.every((planet) => isCombusted(playerChart.planets[planet], opening.state[planet]));
    const next = {
      ...entered,
      state: opening.state,
      encounter: { ...encounter, selfNecessity: opening.necessity, resolved: wiped },
      // The node keeps the ruler its encounter started under; a later unlock does not change it.
      map: { ...entered.map, rolledNodes: { ...entered.map.rolledNodes, [nodeId]: { ...content, ruler: encounterRuler(encounter) } } },
    };
    if (wiped) next.map = { ...next.map, outcomes: { ...next.map.outcomes, [nodeId]: {
      nodeId, kind: "relational", summary: `Encounter · ${encounter.opponentChart.name}`, lightDelta: 0,
      combusts: newlyCombusted(playerChart, entered.state, opening.state),
    } } };
    return next;
  }
  const rng = mulberry32(encounterIdSeed ?? hashString(`${run.id}_${content.house}_${nodeId}`));
  const { scenarioId } = pickScenario(content.house, houseSign(chart, content.house), run.seenScenarioIds, rng);
  return {
    ...entered,
    encounter: beginNarrativeEncounter({ run: entered, house: content.house, scenarioId }),
    seenScenarioIds: [...run.seenScenarioIds, scenarioId],
  };
}

/** The seventh map is complete or every fielded planet is at zero Health. */
export function isOver(run: Run, chart: Chart, numRelationalEncounters: number): boolean {
  if (run.mapsCompleted >= MAPS_PER_RUN) return true;
  const tier = unlockedPlanets(numRelationalEncounters);
  const planets = runChart(chart, run).planets;
  return tier.length > 0 && tier.every((p) => isCombusted(planets[p], run.state[p]));
}

/** The Crossing waits for Continue, including on the seventh map. */
export function isAtCrossing(run: Run, chart: Chart, numRelationalEncounters: number): boolean {
  return !run.encounter && run.map.currentNodeId === TERMINAL_NODE_ID && !isOver(run, chart, numRelationalEncounters);
}

/** Carry Health and gains across maps. The seventh map stays visible after completion. */
export function rolloverMap(run: Run, seed?: number): Run {
  const mapsCompleted = run.mapsCompleted + 1;
  if (mapsCompleted >= MAPS_PER_RUN) {
    return { ...run, mapsCompleted, encounter: null };
  }
  const events = [...run.events, { kind: "map-completed" as const, map: run.map }];
  return { ...run, map: newMapState(seed ?? randomSeed()), mapsCompleted, encounter: null, events };
}
