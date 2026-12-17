import { cloneSideState, runChart } from "./chart";
import { remainingResolve } from "./combust";
import { previewOption } from "./narrative";
import { getEffectiveStatsFromPlacement, STAT_KEYS } from "./relational";
import { isOver, MAPS_PER_RUN } from "./run";
import type { PlanetName, PlanetStats, Prince, Run } from "./types";
import { unlockedPlanets } from "./unlocks";

export interface CrossingVisit {
  run: Run;
  relinquished: PlanetName[];
}

export type CrossingAction =
  | { kind: "restore"; target: PlanetName }
  | { kind: "relinquish"; planet: PlanetName; stat: keyof PlanetStats }
  | { kind: "release" };

export const RESTORE = { cost: 48, health: 12 } as const;
export const RELINQUISH_STEP = 12;
const PRICES = [12, 12, 24, 24, 48, 48, 96];

export function relinquishPrice(run: Run): number {
  return PRICES[Math.min(run.mapsCompleted, MAPS_PER_RUN - 1)]!;
}

/** At the last crossing even dark planets can release all their gains. */
function releaseAll(prince: Prince, visit: CrossingVisit): CrossingVisit | null {
  const { run } = visit;
  const unlocked = unlockedPlanets(prince.numRelationalEncounters);
  const gains = { ...run.gains };
  let steps = 0;
  for (const planet of unlocked) {
    const changes = { ...run.gains[planet] };
    for (const stat of STAT_KEYS) {
      if (changes[stat] <= 0) continue;
      steps += changes[stat] / RELINQUISH_STEP;
      changes[stat] = 0;
    }
    gains[planet] = changes;
  }
  if (!steps) return null;

  const state = cloneSideState(run.state);
  const { planets } = runChart(prince.chart, { gains });
  for (const planet of unlocked) {
    const max = getEffectiveStatsFromPlacement(planets[planet]).resolve;
    state[planet].tension = Math.min(state[planet].tension, max);
  }
  const light = run.light + steps * relinquishPrice(run);
  return { ...visit, run: { ...run, gains, state, light } };
}

/** Trades update the draft. Continue carries the resulting run to the next map. */
export function previewCrossing(prince: Prince, visit: CrossingVisit, action: CrossingAction): CrossingVisit | null {
  const { run } = visit;
  if (isOver(run, prince.chart, prince.numRelationalEncounters)) return null;

  if (run.mapsCompleted === MAPS_PER_RUN - 1) {
    return action.kind === "release" ? releaseAll(prince, visit) : null;
  }
  if (action.kind === "release") return null;

  const context = {
    unlocked: unlockedPlanets(prince.numRelationalEncounters),
    placements: runChart(prince.chart, run).planets,
    perPlanetState: run.state,
    occupants: [],
    joyPlanet: null,
  };
  if (action.kind === "restore") {
    const result = previewOption(run, context, {
      id: "restore", target: "chosen", cost: RESTORE.cost, effects: [{ kind: "tension", delta: -RESTORE.health }],
    }, { chosen: action.target });
    return result.ok ? { ...visit, run: result.success } : null;
  }

  const { planet, stat } = action;
  if (visit.relinquished.includes(planet) || run.gains[planet][stat] < RELINQUISH_STEP) return null;
  // A normal release must leave the planet lit, even when reducing max Health.
  const health = remainingResolve(context.placements[planet], run.state[planet]);
  if (health <= (stat === "resolve" ? RELINQUISH_STEP : 0)) return null;
  const result = previewOption(run, context, {
    id: "relinquish", target: "chosen", effects: [{ kind: "gain", stat, amount: -RELINQUISH_STEP }],
  }, { chosen: planet });
  if (!result.ok) return null;
  return {
    ...visit,
    run: { ...result.success, light: run.light + relinquishPrice(run) },
    relinquished: [...visit.relinquished, planet],
  };
}
