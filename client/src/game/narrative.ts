import { HOUSE_OFFERS } from "@/data/house-offers";
import { HOUSES } from "@/data/houses";
import { houseSign, runChart } from "./chart";
import { newlyCombusted, remainingResolve } from "./combust";
import { drawResponses, type Choice, type NarrativeContext, type Selection } from "./house-draw";
import { hashString, mulberry32 } from "./rng";
import type { Prince, Run } from "./types";
import { unlockedPlanets } from "./unlocks";

export { joyPresent, type Choice, type NarrativeContext, type Selection } from "./house-draw";

export function narrativeContext(prince: Prince, run: Run, house: number, devUnlockAll = false): NarrativeContext {
  const { joy } = HOUSES[house - 1]!;
  const unlocked = unlockedPlanets(prince.numRelationalEncounters, devUnlockAll);
  const placements = runChart(prince.chart, run).planets;
  const sign = houseSign(prince.chart, house);
  return {
    joyPlanet: joy, unlocked, placements, perPlanetState: run.state,
    occupants: unlocked.map((p) => placements[p]).filter((p) => p.sign === sign),
  };
}

/** Draw once for the visit. Every preview starts from the same arrival state. */
export function houseVisit(run: Run, prince: Prince, context?: NarrativeContext) {
  const encounter = run.encounter;
  if (encounter?.kind !== "narrative" || encounter.resolved) return null;
  const house = HOUSE_OFFERS[encounter.house - 1];
  if (!house) return null;
  const ctx = context ?? narrativeContext(prince, run, encounter.house);
  const nodeId = run.map.currentNodeId;
  const rng = mulberry32(hashString(`house_${run.seed}_${run.map.seed}_${nodeId}`));
  const options = drawResponses(house, ctx, rng);
  for (const option of options) {
    if (run.light < (option.offer.lightCost ?? 0)) option.selections = [];
  }

  const resolve = (id: Choice, { chosen, partner }: Selection = {}): Run | null => {
    const row = options.find((o) => o.id === id);
    if (!row?.selections.some((s) => s.chosen === chosen && s.partner === partner)) return null;
    const state = { ...run.state };
    const gains = { ...run.gains };
    const light = run.light - (row.offer.lightCost ?? 0);
    for (const [i, effect] of row.offer.planets.entries()) {
      const planet = (i === 0 ? chosen : partner)!;
      const before = run.gains[planet];
      const capacity = (effect.constitution ?? 0) - (effect.earnedConstitutionCost ?? 0);
      gains[planet] = {
        resolve: before.resolve + capacity,
        affliction: before.affliction + (effect.damage ?? 0) - (effect.damageCost ?? 0),
        testimony: before.testimony + (effect.healing ?? 0),
        luck: before.luck + (effect.fortune ?? 0),
      };
      // Move the deficit with the capacity so only payment and restoration change Health.
      const health = remainingResolve(ctx.placements[planet], run.state[planet]);
      const paid = effect.healthCost === "all" ? health : Math.min(health, effect.healthCost ?? 0);
      state[planet] = { tension: Math.max(0, run.state[planet].tension + capacity + paid - (effect.restore ?? 0)) };
    }

    const combusts = newlyCombusted(runChart(prince.chart, { gains }), run.state, state, ctx.placements);
    const summary = `${HOUSES[encounter.house - 1]!.name} · ${id}`;
    return {
      ...run, state, gains, light,
      encounter: { ...encounter, resolved: true, joy: id === "joy" },
      map: {
        ...run.map,
        outcomes: {
          ...run.map.outcomes,
          [nodeId]: { nodeId, kind: "narrative", summary, lightDelta: light - run.light, combusts },
        },
      },
    };
  };
  return { options, resolve };
}
