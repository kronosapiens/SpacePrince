import { cloneSideState, runChart } from "./chart";
import { remainingResolve } from "./combust";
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

export const RESTORE_HEALTH = 24;
export const RELINQUISH_STEP = 12;
export const RELINQUISH_PRICE = 12;

export function restorePrice(mapsCompleted: number): number {
  return 48 + 12 * mapsCompleted;
}

/** At the last crossing even dark planets can release all their gains. */
function releaseAll(prince: Prince, visit: CrossingVisit, unlocked: PlanetName[]): CrossingVisit | null {
  const { run } = visit;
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
  const light = run.light + steps * RELINQUISH_PRICE;
  return { ...visit, run: { ...run, gains, state, light } };
}

/** Trades update the draft. Continue carries the resulting run to the next map. */
export function previewCrossing(
  prince: Prince, visit: CrossingVisit, action: CrossingAction,
  unlocked = unlockedPlanets(prince.numRelationalEncounters),
): CrossingVisit | null {
  const { run } = visit;
  if (isOver(run, prince.chart, prince.numRelationalEncounters)) return null;

  if (run.mapsCompleted === MAPS_PER_RUN - 1) {
    return action.kind === "release" ? releaseAll(prince, visit, unlocked) : null;
  }
  if (action.kind === "release") return null;

  if (action.kind === "restore") {
    const { target } = action;
    const cost = restorePrice(run.mapsCompleted);
    const { tension } = run.state[target];
    if (!unlocked.includes(target) || tension <= 0 || run.light < cost) return null;
    const state = { ...run.state, [target]: { tension: Math.max(0, tension - RESTORE_HEALTH) } };
    return { ...visit, run: { ...run, state, light: run.light - cost } };
  }

  const { planet, stat } = action;
  const earned = run.gains[planet];
  if (!unlocked.includes(planet) || visit.relinquished.includes(planet) || earned[stat] < RELINQUISH_STEP) return null;
  // A normal release must leave the planet lit, even when reducing max Health.
  const health = remainingResolve(runChart(prince.chart, run).planets[planet], run.state[planet]);
  if (health <= (stat === "resolve" ? RELINQUISH_STEP : 0)) return null;
  const gains = { ...run.gains, [planet]: { ...earned, [stat]: earned[stat] - RELINQUISH_STEP } };
  return {
    ...visit,
    run: { ...run, gains, light: run.light + RELINQUISH_PRICE },
    relinquished: [...visit.relinquished, planet],
  };
}
