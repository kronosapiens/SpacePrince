import { MAPS_PER_RUN } from "@/game/run";
import { clusterInterval, mean, resamples, sum } from "./aggregate";
import { ENCOUNTERS, RECOVERIES, ROUTES, TRAININGS, type Outcome, type Study, type StudyOptions } from "./study";

export const METHOD = 8;

export const controls = RECOVERIES.flatMap((recovery) => TRAININGS.flatMap((training) =>
  ROUTES.map((route) => ({ recovery, training, route }))));
const combinations = ENCOUNTERS.flatMap((encounter) => controls.map((rules) => ({ encounter, ...rules })));
const pairs = ENCOUNTERS.flatMap((a, i) => ENCOUNTERS.slice(0, i).map((b) => ({ a, b })));
export type Rules = typeof combinations[number];

function light(starts: Study, { encounter, recovery, training, route }: Rules) {
  const charts = starts.map((games) => games.map((start) => start[encounter][recovery][training][route].light));
  return { charts, mean: mean(charts.flat()) };
}

/** Compare the same chart and game in each sample. Keep a chart's games together in every draw. */
function compare(a: ReturnType<typeof light>, b: ReturnType<typeof light>, draws: number[][]) {
  const changes = a.charts.map((games, i) => games.map((value, j) => value - b.charts[i]![j]!));
  const all = changes.flat();
  return {
    ratio: b.mean === 0 ? null : a.mean / b.mean,
    higher: 100 * all.filter((delta) => delta > 0).length / all.length,
    tied: 100 * all.filter((delta) => delta === 0).length / all.length,
    difference: {
      mean: mean(all),
      ci: clusterInterval(changes.map((games) => ({ sum: sum(games), count: games.length })), draws),
    },
  };
}

export type Comparison = ReturnType<typeof compare>;

export function summarizeStudy(starts: Study, options: StudyOptions) {
  const draws = resamples(starts.length, options.seeds[0]!);
  const strategies = combinations.map((rules) => {
    const { encounter, recovery, training, route } = rules;
    const runs = starts.flatMap((games) => games.map((start) => start[encounter][recovery][training][route]));
    const average = (key: keyof Outcome) => mean(runs.map((run) => run[key]));
    const endings = Array.from({ length: MAPS_PER_RUN }, (_, i) =>
      100 * runs.filter((run) => run.terminalMap === i + 1).length / runs.length);
    return {
      ...rules, light: average("light"), lastMap: average("terminalMap"), endings,
      earnings: average("earnings"), releases: average("releases"), fees: average("fees"), restores: average("restores"),
    };
  });

  // Match each choice against its alternative, holding the other three rules fixed.
  const routes = combinations.filter((r) => r.route === "explore").map(({ route, ...fixed }) => {
    const explore = light(starts, { ...fixed, route });
    const rush = light(starts, { ...fixed, route: "rush" });
    return { ...fixed, explore: explore.mean, rush: rush.mean, ...compare(explore, rush, draws) };
  });
  const trainings = combinations.filter((r) => r.training === "train").map(({ training, ...fixed }) => {
    const train = light(starts, { ...fixed, training });
    const skip = light(starts, { ...fixed, training: "skip" });
    return { ...fixed, train: train.mean, skip: skip.mean, ...compare(train, skip, draws) };
  });
  const recoveries = combinations.filter((r) => r.recovery === "restore").map(({ recovery, ...fixed }) => {
    const restore = light(starts, { ...fixed, recovery });
    const save = light(starts, { ...fixed, recovery: "save" });
    return { ...fixed, restore: restore.mean, save: save.mean, ...compare(restore, save, draws) };
  });
  const comparisons = controls.flatMap((rules) => pairs.map(({ a, b }) => ({
    ...rules, a, b, ...compare(light(starts, { ...rules, encounter: a }), light(starts, { ...rules, encounter: b }), draws),
  })));
  return { strategies, routes, trainings, recoveries, comparisons };
}

export function compareStudies(before: Study, after: Study, options: StudyOptions) {
  const draws = resamples(before.length, options.seeds[0]!);
  return combinations.map((rules) => {
    const baseline = light(before, rules), candidate = light(after, rules);
    return { ...rules, before: baseline.mean, after: candidate.mean, ...compare(candidate, baseline, draws) };
  });
}
