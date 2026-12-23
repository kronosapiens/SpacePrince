import { MAPS_PER_RUN } from "@/game/run";
import { chartSeed, gameSeed } from "./batch";
import { referenceCrossing, type Recovery, type Trial } from "./play";
import { referencePolicy, simplePolicy } from "./reference";
import { runTrial, type RunSummary } from "./runner";

const ruler = referencePolicy();
const simpleRuler = simplePolicy();
const simpleAttack = simplePolicy({ attack: true });
const strategies = {
  ruler,
  attack: referencePolicy({ attack: true }),
  random: referencePolicy({ training: "random" }),
  skip: referencePolicy({ training: "skip" }),
  noRecovery: ruler,
  immediate: referencePolicy({ immediate: true }),
  healing: referencePolicy({ training: "healing" }),
  damage: referencePolicy({ training: "damage" }),
  rush: referencePolicy({ rush: true }),
  simpleRuler, simpleAttack,
  coveredRuler: simpleRuler,
  coveredAttack: simpleAttack,
};
export type StrategyName = keyof typeof strategies;
export const STRATEGIES = Object.keys(strategies) as StrategyName[];
export type Outcome = Pick<RunSummary, "light" | "mapsCompleted" | "relationalTurns">;
export type Pair = Record<StrategyName, Outcome>;
export interface MapTotals { encounters: number; light: number; healthLost: number }
export const emptyMaps = (): MapTotals[] =>
  Array.from({ length: MAPS_PER_RUN }, () => ({ encounters: 0, light: 0, healthLost: 0 }));

// The strategy name seeds tie breaks. The December studies shared this stream across all policies.
function trial(seed: number, chart: number, game: number): Trial {
  return { chartSeed: chartSeed(seed, chart), gameSeed: gameSeed(seed, chart, game),
    strategy: "light-encounters", strategySeed: 0 };
}

function simulate(t: Trial, strategy: StrategyName, startingLifetimeRelationalEncounterCount?: number) {
  const recovery: Recovery = strategy === "noRecovery" ? "skip"
    : strategy === "coveredAttack" || strategy === "coveredRuler" ? "cover" : "buy";
  return runTrial(t, strategies[strategy], {
    startingLifetimeRelationalEncounterCount, matchedArrivals: true,
    crossing: (prince, run) => referenceCrossing(prince, run, recovery),
  });
}

/** All strategies see the same Prince and game seed. Keep no turn histories after measurement. */
export function evaluateStart(seed: number, chart: number, game: number, newPrince: boolean, maps: MapTotals[]): Pair {
  const t = trial(seed, chart, game);
  const pair = {} as Pair;
  for (const strategy of STRATEGIES) {
    const { summary: { light, mapsCompleted, relationalTurns }, steps } = simulate(t, strategy, newPrince ? 0 : undefined);
    pair[strategy] = { light, mapsCompleted, relationalTurns };
    if (strategy !== "ruler") continue;
    let map = maps[0]!;
    for (const step of steps) {
      if (step.kind === "enter" && step.encounter === "relational") {
        map = maps[step.map - 1]!;
        map.encounters++;
      } else if (step.kind === "turn") {
        map.light += step.lightGain;
        map.healthLost += step.tensionChange.created - step.tensionChange.eased;
      }
    }
  }
  return pair;
}

export function improved(first: Outcome, next: Outcome): boolean {
  return next.mapsCompleted > first.mapsCompleted && next.light > first.light;
}

/** An identical first attempt, then two continuations with separate unlock histories. */
export function evaluateSequence(seed: number, chart: number) {
  const first = simulate(trial(seed, chart, 0), "simpleAttack", 0).summary;
  function replay(strategy: "simpleAttack" | "simpleRuler") {
    let lifetime = first.finalLifetimeRelationalEncounterCount;
    for (const game of [1, 2]) {
      const next = simulate(trial(seed, chart, game), strategy, lifetime).summary;
      if (improved(first, next)) return true;
      lifetime = next.finalLifetimeRelationalEncounterCount;
    }
    return false;
  }
  return { switched: replay("simpleRuler"), continued: replay("simpleAttack") };
}

export function studyOptions({ newPrince = false, quick = false, seed }: { newPrince?: boolean; quick?: boolean; seed?: number } = {}) {
  return {
    newPrince,
    seeds: seed === undefined ? [145041, 145042] : [seed, seed + 1],
    charts: quick ? 10 : 120,
    games: 5,
    // Only a new Prince has three runs of learning to follow.
    sequenceSeeds: !newPrince ? [] : seed === undefined ? [151401, 151402] : [seed + 2, seed + 3],
    sequences: quick ? 10 : 300,
  };
}
export type StudyOptions = ReturnType<typeof studyOptions>;

export function runStudy(options: StudyOptions, progress: (done: number) => void) {
  const maps = emptyMaps();
  let done = 0;
  const starts = options.seeds.flatMap((seed) => Array.from({ length: options.charts }, (_, chart) => {
    const games = Array.from({ length: options.games }, (_, game) => evaluateStart(seed, chart, game, options.newPrince, maps));
    progress(++done);
    return games;
  }));
  const sequences = options.sequenceSeeds.flatMap((seed) => Array.from({ length: options.sequences }, (_, chart) => {
    const result = evaluateSequence(seed, chart);
    progress(++done);
    return result;
  }));
  return { starts, maps, sequences };
}
