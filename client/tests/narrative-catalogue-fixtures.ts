import { blankGains, blankSideState, derivePlacements, getDignity, runChart } from "@/game/chart";
import { remainingResolve } from "@/game/combust";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { PLANETS, SIGNS } from "@/game/data";
import type { NarrativeScenario } from "@/data/narrative-scenarios";
import { houseVisit } from "@/game/narrative";
import { beginNarrativeEncounter } from "@/game/encounter";
import { beginRun } from "@/game/run";
import type { PlanetName, Prince, Run } from "@/game/types";
import { unlockedPlanets } from "@/game/unlocks";
import { createStubPrince } from "./fixtures";

export const BASE_PRINCE = createStubPrince();
const BASE_RUN = beginRun(42);

export const CATALOGUE_STATES = [
  { name: "first-healthy-penniless", tier: 0, condition: "clean", light: 0, occupancy: "empty" },
  { name: "first-near-combustion-penniless", tier: 0, condition: "near combustion", light: 0, occupancy: "empty" },
  { name: "four-wounded-funded", tier: 4, condition: "injured", light: 120, occupancy: "empty" },
  { name: "full-healthy-funded", tier: 32, condition: "clean", light: 360, occupancy: "empty" },
  { name: "full-wounded-funded", tier: 32, condition: "injured", light: 360, occupancy: "empty" },
  { name: "full-near-combustion-penniless", tier: 32, condition: "near combustion", light: 0, occupancy: "empty" },
  { name: "full-one-lit-penniless", tier: 32, condition: "one lit", light: 0, occupancy: "empty" },
  { name: "favorable-wounded-funded", tier: 32, condition: "injured", light: 360, occupancy: "favorable" },
  { name: "adverse-wounded-funded", tier: 32, condition: "injured", light: 360, occupancy: "adverse" },
] as const;

type Sample = typeof CATALOGUE_STATES[number];

export function chartFor(scene: NarrativeScenario, occupancy: Sample["occupancy"]) {
  const signIndex = SIGNS.indexOf(scene.sign);
  const dignities = occupancy === "favorable" ? ["Domicile", "Exaltation"] : ["Detriment", "Fall"];
  const occupant = occupancy === "empty" ? undefined : PLANETS.find((p) => dignities.includes(getDignity(p, scene.sign)));
  const longitudes = Object.fromEntries(PLANETS.map((p, i) =>
    [p, (p === occupant ? signIndex : (signIndex + 1 + i) % 12) * 30 + 15],
  )) as Record<PlanetName, number>;
  return {
    ...BASE_PRINCE.chart,
    ...derivePlacements({ longitudes, ascendantLongitude: ((signIndex - scene.house + 13) % 12) * 30, isDiurnal: true }),
  };
}

export function stateFor(scene: NarrativeScenario, prince: Prince, condition: Sample["condition"], light: number) {
  const run: Run = { ...BASE_RUN, light, state: blankSideState(), gains: blankGains() };
  const roster = unlockedPlanets(prince.numRelationalEncounters);
  for (const [i, p] of roster.entries()) {
    const resolve = getEffectiveStatsFromPlacement(prince.chart.planets[p]).resolve;
    run.state[p].tension = condition === "clean" ? 0
      : condition === "near combustion" ? resolve - 1
      : condition === "one lit" && i > 0 ? resolve
      : Math.min(resolve - 12, 6 + i * 6);
  }
  return { ...run, encounter: beginNarrativeEncounter({ run, house: scene.house, scenarioId: scene.scenarioId }) };
}

export function catalogueState(scene: NarrativeScenario, sample: Sample) {
  const prince = { ...BASE_PRINCE, chart: chartFor(scene, sample.occupancy), numRelationalEncounters: sample.tier };
  return { prince, run: stateFor(scene, prince, sample.condition, sample.light) };
}

export function narrativeMeasures(prince: Prince, run: Run) {
  const chart = runChart(prince.chart, run);
  const roster = unlockedPlanets(prince.numRelationalEncounters);
  const remaining = Object.fromEntries(roster.map((p) =>
    [p, Math.max(0, remainingResolve(chart.planets[p], run.state[p]))])) as Partial<Record<PlanetName, number>>;
  return {
    light: run.light,
    capacity: Object.values(remaining).reduce((sum, amount) => sum + amount, 0),
    remaining,
    lit: roster.filter((p) => remaining[p]! > 0),
    gains: run.gains,
  };
}

export function narrativeOutcomes(prince: Prince, run: Run) {
  const { options, resolve } = houseVisit(run, prince)!;
  return options.flatMap((option) => option.selections.map((selection) => {
    const next = resolve(option.id, selection);
    if (next?.encounter?.kind !== "narrative") throw new Error(`Invalid narrative choice: ${option.id}`);
    return { option, selection, joy: !!next.encounter.joy, after: narrativeMeasures(prince, next) };
  }));
}
