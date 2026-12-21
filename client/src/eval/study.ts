import { MAPS_PER_RUN } from "@/game/run";
import { chartSeed, gameSeed } from "./batch";
import { referenceCrossing, type Recovery, type Trial } from "./play";
import { referencePolicy } from "./reference";
import { runTrial, type RunSummary } from "./runner";

export const ROSTERS = ["full", "first"] as const;
export type Roster = typeof ROSTERS[number];

const ruler = referencePolicy();
const attack = referencePolicy({ attack: true });
const strategies = {
  ruler, attack,
  random: referencePolicy({ training: "random" }),
  skip: referencePolicy({ training: "skip" }),
  noRecovery: ruler,
  immediate: referencePolicy({ immediate: true }),
  healing: referencePolicy({ training: "healing" }),
  damage: referencePolicy({ training: "damage" }),
  rush: referencePolicy({ rush: true }),
  coveredRuler: ruler,
  coveredAttack: attack,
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
export function evaluateStart(seed: number, chart: number, game: number, roster: Roster, maps: MapTotals[]): Pair {
  const t = trial(seed, chart, game);
  const pair = {} as Pair;
  for (const strategy of STRATEGIES) {
    const { summary: { light, mapsCompleted, relationalTurns }, steps } = simulate(t, strategy, roster === "first" ? 0 : undefined);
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
  const first = simulate(trial(seed, chart, 0), "attack", 0).summary;
  function replay(strategy: "attack" | "ruler") {
    let lifetime = first.finalLifetimeRelationalEncounterCount;
    for (const game of [1, 2]) {
      const next = simulate(trial(seed, chart, game), strategy, lifetime).summary;
      if (improved(first, next)) return true;
      lifetime = next.finalLifetimeRelationalEncounterCount;
    }
    return false;
  }
  return { switched: replay("ruler"), continued: replay("attack") };
}

export function studyOptions(quick: boolean, seed?: number) {
  return {
    seeds: seed === undefined ? [145041, 145042] : [seed, seed + 1],
    sequenceSeeds: seed === undefined ? [151401, 151402] : [seed + 2, seed + 3],
    charts: quick ? 10 : 120,
    sequences: quick ? 10 : 300,
    games: 5,
  };
}

export function runStudy(options: ReturnType<typeof studyOptions>, progress: (done: number) => void) {
  const maps = { full: emptyMaps(), first: emptyMaps() };
  let done = 0;
  const starts = options.seeds.flatMap((seed) => Array.from({ length: options.charts }, (_, chart) => {
    const play = (roster: Roster) => Array.from({ length: options.games }, (_, game) =>
      evaluateStart(seed, chart, game, roster, maps[roster]));
    const pair = { full: play("full"), first: play("first") };
    progress(++done);
    return pair;
  }));
  const sequences = options.sequenceSeeds.flatMap((seed) => Array.from({ length: options.sequences }, (_, chart) => {
    const result = evaluateSequence(seed, chart);
    progress(++done);
    return result;
  }));
  return { starts, maps, sequences };
}
