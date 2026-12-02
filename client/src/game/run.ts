import { pickScenario } from "@/data/narrative-scenarios";
import { blankGains, blankSideState, cloneSideState, houseSign, runChart } from "./chart";
import { fortuneChance, getEffectiveStats } from "./relational";
import { isCombusted, newlyCombusted, uncombust } from "./combust";
import { beginRelationalEncounter, beginNarrativeEncounter, encounterRuler } from "./encounter";
import { applyNecessity } from "./necessity";
import { rollNodeContent } from "./map-content";
import { buildMapGraph, ROOT_NODE_ID, TERMINAL_NODE_ID } from "./map-gen";
import { hashString, mulberry32, randomSeed } from "./rng";
import { unlockedPlanets } from "./unlocks";
import type { Chart, MapBoundary, MapState, NodeContent, PlanetName, Run, SideState } from "./types";

/** A run spans up to seven maps; the seventh's completion ends it (MECHANICS §11). */
export const MAPS_PER_RUN = 7;

export function newMapState(seed: number): MapState {
  const graph = buildMapGraph(seed);
  // Every node's content is fixed at map creation, seeded on (map seed, node
  // id). Onchain the map seed itself is a VRF draw at creation — a map is
  // unknowable until it exists, then fully derivable, and the client renders
  // all of it (no fog of war). The root is an entry, not an encounter, so it
  // carries no content.
  const rolledNodes: Record<string, NodeContent> = {};
  for (const node of graph.nodes) {
    if (node.id === ROOT_NODE_ID) continue;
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
 *  search, so it holds only for this generator: four relational encounters on
 *  the central nodes every route passes, narrative encounters on the two pairs between. */
export const FIRST_MAP_SEED = 127977;

export function beginRun(
  chart: Chart,
  seed = randomSeed(),
  lifetimeRelationalEncounterCount = 0,
  devUnlockAll = false,
  mapSeed = Math.floor(mulberry32(seed)() * 2 ** 31),
): Run {
  const roster = unlockedPlanets(lifetimeRelationalEncounterCount, devUnlockAll);
  const crossed = rollMapBoundary(
    chart, blankSideState(), roster,
    mulberry32(hashString(`${mapSeed}_boundary`)),
  );
  return {
    id: `run_${seed}`,
    seed,
    state: crossed.state,
    light: 0,
    gains: blankGains(),
    map: { ...newMapState(mapSeed), boundary: crossed.boundary },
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

/** Commit a node and initialize its encounter from entry randomness.
 *  The node's kind, house and Other do not depend on that randomness, and a
 *  relational node records the ruler it starts under; narrative selection draws
 *  from the matching house/sign's unseen pool and joins the no-repeat history. */
export function enterNode(input: EnterNodeInput): Run {
  const { run, chart, nodeId, lifetimeRelationalEncounterCount, devUnlockAll, encounterIdSeed } = input;
  const content = run.map.rolledNodes[nodeId];
  if (!content) throw new Error(`Node ${nodeId} has no content`);
  const entered: Run = {
    ...run,
    map: { ...run.map, currentNodeId: nodeId, visitedNodeIds: [...run.map.visitedNodeIds, nodeId] },
  };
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

/** Whether a run has ended — derived, never stored (STATE.md). A run is over
 *  when the seventh map is finished (completion) or every planet the player has
 *  *fielded* (its unlock tier) is combust (full combustion). Needs the chart
 *  because combustion is itself derived — tension against each planet's Resolve,
 *  which the run's gains change. */
export function isOver(run: Run, chart: Chart, numRelationalEncounters: number): boolean {
  if (run.mapsCompleted >= MAPS_PER_RUN) return true;
  const tier = unlockedPlanets(numRelationalEncounters);
  const planets = runChart(chart, run).planets;
  return tier.length > 0 && tier.every((p) => isCombusted(planets[p], run.state[p]));
}

/**
 * The map boundary, rolled from the new map's seed. Each combusted fielded
 * planet rolls Fortune to return at half Resolve; lit planets are unchanged.
 * Returns the crossed state and the record the map screen shows on entry.
 */
export function rollMapBoundary(
  chart: Chart,
  state: SideState,
  roster: PlanetName[],
  rng: () => number,
): { state: SideState; boundary: MapBoundary } {
  const next = cloneSideState(state);
  const uncombusts: MapBoundary["uncombusts"] = [];
  for (const planet of roster) {
    if (!isCombusted(chart.planets[planet], next[planet])) continue;
    const chance = fortuneChance(getEffectiveStats(chart, planet).luck);
    const success = rng() < chance;
    if (success) uncombust(chart.planets[planet], next[planet]);
    uncombusts.push({ planet, chance, success });
  }
  return { state: next, boundary: { uncombusts, necessity: [] } };
}

/** Whether the run crosses into its next map: the terminal node's encounter
 *  has cleared and the run is not over. Full combustion ends the run first,
 *  so a spent chart never reaches the boundary's uncombust rolls. */
export function shouldRolloverMap(run: Run, chart: Chart, numRelationalEncounters: number): boolean {
  return !run.encounter && run.map.currentNodeId === TERMINAL_NODE_ID && !isOver(run, chart, numRelationalEncounters);
}

/** Called at L7 traversal. Bumps `mapsCompleted`; for a non-final map it archives
 *  the finished map to the event log, generates a fresh one, and passes the
 *  chart, with the run's gains, through the map boundary's uncombust rolls,
 *  seeded by the new map. The seventh completion ends the
 *  run: the final map stays current (not archived). */
export function rolloverMap(
  run: Run,
  chart: Chart,
  roster: PlanetName[],
  seed = randomSeed(),
): Run {
  const mapsCompleted = run.mapsCompleted + 1;
  if (mapsCompleted >= MAPS_PER_RUN) {
    return { ...run, mapsCompleted, encounter: null };
  }
  const events = [...run.events, { kind: "map-completed" as const, map: run.map }];
  const crossed = rollMapBoundary(
    runChart(chart, run), run.state, roster,
    mulberry32(hashString(`${seed}_boundary`)),
  );
  const map: MapState = { ...newMapState(seed), boundary: crossed.boundary };
  return { ...run, map, state: crossed.state, mapsCompleted, encounter: null, events };
}
