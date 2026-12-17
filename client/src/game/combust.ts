import { PLANETS } from "./data";
import { getEffectiveStatsFromPlacement } from "./relational";
import type { Chart, PlanetName, PlanetPlacement, PlanetState, SideState } from "./types";

/**
 * Remaining Resolve (MECHANICS.md §10) — what a planet has left: its Resolve
 * less the tension on it. Resolve is the effective stat, base plus placement
 * bonuses and the run's gains, in the same units as tension.
 */
export function remainingResolve(placement: PlanetPlacement, state: PlanetState): number {
  return getEffectiveStatsFromPlacement(placement).resolve - state.tension;
}

/** A planet goes dark at zero Health. */
export function isCombusted(placement: PlanetPlacement, state: PlanetState): boolean {
  return remainingResolve(placement, state) <= 0;
}

/**
 * Would a direct blow of `amount` combust this planet? Drives the ambient
 * combust warning: choice-independent, so it can be shown before the player
 * picks — on their own candidates against the incoming blow, and on the
 * opponent's actor against the strongest answer.
 */
export function wouldCombust(
  placement: PlanetPlacement,
  state: PlanetState,
  amount: number,
): boolean {
  const health = remainingResolve(placement, state);
  return health > 0 && amount >= health;
}

/** The planets combusted in `after` but not in `before` — the diff the
 *  outcome records and the resolution flashes read. */
export function newlyCombusted(chart: Chart, before: SideState, after: SideState): PlanetName[] {
  return PLANETS.filter(
    (p) => isCombusted(chart.planets[p], after[p]) && !isCombusted(chart.planets[p], before[p]),
  );
}

/** Trading a stat in a house returns a planet at half Health. */
export function uncombust(placement: PlanetPlacement, state: PlanetState): void {
  state.tension = getEffectiveStatsFromPlacement(placement).resolve / 2;
}
