import { chartSeed, gameSeed } from "./batch";
import { RECOVERIES, type Recovery, type Trial } from "./play";
import { encounters, player, TRAININGS, type Training } from "./reference";
import { ROUTES, type Route } from "./routes";
import { runTrial, type RunRecord, type RunSummary } from "./runner";

export { RECOVERIES, ROUTES, TRAININGS, type Recovery, type Route, type Training };
export type Encounter = keyof typeof encounters;
export const ENCOUNTERS = Object.keys(encounters) as Encounter[];
export type Outcome = Pick<RunSummary, "light" | "mapsCompleted"> & {
  earnings: number; releases: number; fees: number; restores: number;
};
export type Start = Record<Encounter, Record<Recovery, Record<Training, Record<Route, Outcome>>>>;
/** One row per chart, with matched games in seed order. */
export type Study = Start[][];

export function studyOptions({ newPrince = false, quick = false, seed }: { newPrince?: boolean; quick?: boolean; seed?: number } = {}) {
  return { newPrince, seeds: seed === undefined ? [20261224, 20261225] : [seed, seed + 1], charts: quick ? 10 : 120, games: 5 };
}
export type StudyOptions = ReturnType<typeof studyOptions>;

function outcome({ summary, steps }: RunRecord): Outcome {
  let earnings = 0, releases = 0, fees = 0, restores = 0;
  for (const step of steps) {
    if (step.kind === "turn") earnings += step.lightGain;
    if (step.kind === "narrative") fees -= step.lightDelta;
    if (step.kind === "crossing") {
      if (step.lightDelta > 0) releases += step.lightDelta;
      else restores -= step.lightDelta;
    }
  }
  return { light: summary.light, mapsCompleted: summary.mapsCompleted, earnings, releases, fees, restores };
}

function evaluateStart(seed: number, chart: number, game: number, newPrince: boolean, draftHouses: boolean): Start {
  // The runner uses the strategy name to seed tie breaks. Share that stream across players.
  const trial: Trial = {
    chartSeed: chartSeed(seed, chart), gameSeed: gameSeed(seed, chart, game),
    strategy: "light-encounters", strategySeed: 0,
  };
  return each(ENCOUNTERS, (encounter) =>
    each(RECOVERIES, (recovery) =>
      each(TRAININGS, (training) =>
        each(ROUTES, (route) => {
          const record = runTrial(trial, player(encounter, training, route, draftHouses), {
            startingLifetimeRelationalEncounterCount: newPrince ? 0 : undefined,
            matchedArrivals: true,
            recovery,
          });
          return outcome(record);
        }))));
}

function each<K extends string, T>(keys: readonly K[], value: (key: K) => T): Record<K, T> {
  return Object.fromEntries(keys.map((key) => [key, value(key)])) as Record<K, T>;
}

export function runStudy(options: StudyOptions, progress: (done: number) => void, draftHouses = false): Study {
  let done = 0;
  return options.seeds.flatMap((seed) => Array.from({ length: options.charts }, (_, chart) => {
    const games = Array.from({ length: options.games }, (_, game) =>
      evaluateStart(seed, chart, game, options.newPrince, draftHouses));
    progress(++done);
    return games;
  }));
}
