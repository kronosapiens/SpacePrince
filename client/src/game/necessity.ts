import { blankSideState, cloneSideState } from "./chart";
import { fortuneChance, getEffectiveStats } from "./relational";
import { remainingResolve } from "./combust";
import type { Chart, NecessityEntry, PlanetName, SideState } from "./types";

/** The tension one missed roll adds to the planet. */
export function necessityPerMiss(chart: Chart, planet: PlanetName): number {
  return getEffectiveStats(chart, planet).resolve / 6;
}

/** Each lit planet in the encounter rolls Fortune once on entry. */
export function applyNecessity(
  chart: Chart,
  state: SideState,
  roster: readonly PlanetName[],
  rng: () => number,
): { state: SideState; necessity: NecessityEntry[] } {
  const next = cloneSideState(state);
  const necessity: NecessityEntry[] = [];
  for (const planet of roster) {
    const ps = next[planet];
    const health = remainingResolve(chart.planets[planet], ps);
    if (health <= 0) continue;
    const chance = fortuneChance(getEffectiveStats(chart, planet).luck);
    const amount = rng() < chance ? 0 : Math.min(necessityPerMiss(chart, planet), health);
    ps.tension += amount;
    necessity.push({ planet, amount });
  }
  return { state: next, necessity };
}

/** Apply the Other's Necessity to a blank state. */
export function applyOtherNecessity(
  chart: Chart,
  roster: readonly PlanetName[],
  rng: () => number,
): { state: SideState; necessity: NecessityEntry[] } {
  return applyNecessity(chart, blankSideState(), roster, rng);
}
