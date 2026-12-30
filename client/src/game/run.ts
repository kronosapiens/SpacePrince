import { pickScenario } from "@/data/narrative-scenarios";
import { blankGains, blankSideState, houseSign, runChart } from "./chart";
import { isCombusted } from "./combust";
import { beginRelationalEncounter, beginNarrativeEncounter, encounterRuler } from "./encounter";
import { rollFortune } from "./fortune";
import { rollArrival, rollNodeContent } from "./map-content";
import { buildMapGraph, ROOT_NODE_ID, TERMINAL_NODE_ID } from "./map-gen";
import { hashString, mulberry32, randomSeed } from "./rng";
import { unlockedPlanets } from "./unlocks";
import type { Chart, MapState, NodeContent, Prince, Run } from "./types";

/** A run spans up to seven maps; the seventh's completion ends it (MECHANICS §11). */
export const MAPS_PER_RUN = 7;

export function newMapState(seed: number): MapState {
  const graph = buildMapGraph(seed);
  const rolledNodes: Record<string, NodeContent> = {};
  for (const node of graph.nodes) {
    if (node.id === ROOT_NODE_ID || node.id === TERMINAL_NODE_ID) continue;
    rolledNodes[node.id] = rollNodeContent(mulberry32(hashString(`${seed}_${node.id}`)));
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

/** Four central relational encounters unlock the Sun before the first Crossing.
 *  The pair between the second and third offers two optional houses (map.md §4). */
export const FIRST_MAP_SEED = 607;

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
    events: [],
  };
}

export interface EnterNodeInput {
  run: Run;
  chart: Chart;
  nodeId: string;
  lifetimeRelationalEncounterCount: number;
  devUnlockAll?: boolean;
  forceNarrativeHouse?: number | null;
  forceRelational?: boolean;
  /** Live entry samples a fresh seed. Tests and forecasts can supply one for replay. */
  encounterIdSeed?: number;
}

/** Draw and record the encounter once the player commits to travel. */
export function enterNode(input: EnterNodeInput): Run {
  const { run, chart, nodeId, lifetimeRelationalEncounterCount, devUnlockAll, encounterIdSeed } = input;
  const entered: Run = {
    ...run,
    map: { ...run.map, currentNodeId: nodeId, visitedNodeIds: [...run.map.visitedNodeIds, nodeId] },
    encounter: null,
  };
  // Older maps may have rolled an encounter at the exit.
  if (nodeId === TERMINAL_NODE_ID) return entered;
  const node = run.map.rolledNodes[nodeId];
  if (!node) throw new Error(`Node ${nodeId} has no content`);
  const arrivalSeed = encounterIdSeed ?? hashString(`${run.seed}_${run.map.seed}_${nodeId}`);
  const content = input.forceNarrativeHouse
    ? { kind: "narrative" as const, house: input.forceNarrativeHouse }
    : rollArrival(input.forceRelational ? "relational" : node.kind, arrivalSeed);
  entered.map.rolledNodes = { ...run.map.rolledNodes, [nodeId]: content };
  if (content.kind === "narrative") return enterHouse(entered, chart, content.house);
  const encounter = beginRelationalEncounter({
    run: entered,
    opponentSeed: content.opponentSeed,
    lifetimeRelationalEncounterCount,
    devUnlockAll,
    encounterIdSeed: arrivalSeed,
  });
  const fortunate = rollFortune(runChart(chart, entered), entered.state, encounter.roster, arrivalSeed);
  entered.map.rolledNodes[nodeId] = { ...content, ruler: encounterRuler(encounter) };
  return { ...entered, encounter: { ...encounter, fortunate } };
}

export function enterHouse(run: Run, chart: Chart, house: number): Run {
  const { scenarioId } = pickScenario(house, houseSign(chart, house));
  return { ...run, encounter: beginNarrativeEncounter({ run, house, scenarioId }) };
}

/** The seventh map is complete or every fielded planet is at zero Health. */
export function isOver(run: Run, chart: Chart, numRelationalEncounters: number): boolean {
  if (run.mapsCompleted >= MAPS_PER_RUN) return true;
  const tier = unlockedPlanets(numRelationalEncounters);
  const planets = runChart(chart, run).planets;
  return tier.length > 0 && tier.every((p) => isCombusted(planets[p], run.state[p]));
}

/** Continue can reveal a planet that keeps the run alive even after the last one goes dark. */
export function hasLiveRun(prince: Prince): boolean {
  const run = prince.runs.at(-1);
  return !!run && (!!run.encounter || !isOver(run, prince.chart, prince.numRelationalEncounters));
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
