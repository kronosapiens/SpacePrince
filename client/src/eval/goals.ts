import { MAPS_PER_RUN } from "@/game/run";
import { clusterInterval, mean, quantile, resamples, sum } from "./aggregate";
import { ENCOUNTERS, RECOVERIES, ROUTES, TRAININGS, type Outcome, type Study, type StudyOptions } from "./study";

export const METHOD = 10;

function pairs<T>(rules: readonly T[]) {
  return rules.flatMap((a, i) => rules.slice(0, i).map((b) => ({ a, b })));
}

export const controls = RECOVERIES.flatMap((recovery) => TRAININGS.flatMap((training) =>
  ROUTES.map((route) => ({ recovery, training, route }))));
const combinations = ENCOUNTERS.flatMap((encounter) => controls.map((rules) => ({ encounter, ...rules })));
const encounterPairs = pairs(ENCOUNTERS);
const trainingPairs = pairs(TRAININGS).reverse();
const trainingMatches = ENCOUNTERS.flatMap((encounter) => RECOVERIES.flatMap((recovery) =>
  ROUTES.flatMap((route) => trainingPairs.map(({ a, b }) => ({ encounter, recovery, route, a, b })))));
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
    const completed = Array.from({ length: MAPS_PER_RUN + 1 }, (_, maps) =>
      100 * runs.filter((run) => run.mapsCompleted === maps).length / runs.length);
    return {
      ...rules, light: average("light"), mapsCompleted: average("mapsCompleted"), completed,
      earnings: average("earnings"), releases: average("releases"), fees: average("fees"), restores: average("restores"),
    };
  });

  // Match each choice against its alternative, holding the other three rules fixed.
  const routes = combinations.filter((r) => r.route === "explore").map(({ route, ...fixed }) => {
    const explore = light(starts, { ...fixed, route });
    const rush = light(starts, { ...fixed, route: "rush" });
    return { ...fixed, explore: explore.mean, rush: rush.mean, ...compare(explore, rush, draws) };
  });
  const trainings = trainingMatches.map(({ a, b, ...fixed }) => {
    const first = light(starts, { ...fixed, training: a });
    const second = light(starts, { ...fixed, training: b });
    return { ...fixed, a, b, meanA: first.mean, meanB: second.mean, ...compare(first, second, draws) };
  });
  const recoveries = combinations.filter((r) => r.recovery === "restore").map(({ recovery, ...fixed }) => {
    const restore = light(starts, { ...fixed, recovery });
    const save = light(starts, { ...fixed, recovery: "save" });
    return { ...fixed, restore: restore.mean, save: save.mean, ...compare(restore, save, draws) };
  });
  const comparisons = controls.flatMap((rules) => encounterPairs.map(({ a, b }) => ({
    ...rules, a, b, ...compare(light(starts, { ...rules, encounter: a }), light(starts, { ...rules, encounter: b }), draws),
  })));
  return { strategies, routes, trainings, recoveries, comparisons };
}

/** The change in A / B between versions, resampling the same charts in all four samples.
 *  Null when a mean of B is zero, or could be in a resample. */
function ratioChange(before: Study, after: Study, a: Rules, b: Rules, draws: number[][]) {
  const totals = (starts: Study, rules: Rules) => light(starts, rules).charts.map(sum);
  const [a0, b0, a1, b1] = [totals(before, a), totals(before, b), totals(after, a), totals(after, b)];
  const change = (charts: number[]) => {
    const total = (values: number[]) => sum(charts.map((i) => values[i]!));
    return total(a1) / total(b1) - total(a0) / total(b0);
  };
  const stats = draws.map(change);
  if (!stats.every(Number.isFinite)) return null;
  return { mean: change(before.map((_, i) => i)), ci: { low: quantile(stats, 0.025), high: quantile(stats, 0.975) } };
}
export type RatioChange = ReturnType<typeof ratioChange>;

export function compareStudies(before: Study, after: Study, options: StudyOptions) {
  const draws = resamples(before.length, options.seeds[0]!);
  const change = (a: Rules, b: Rules) => ratioChange(before, after, a, b, draws);
  const strategies = combinations.map((rules) => {
    const baseline = light(before, rules), candidate = light(after, rules);
    return { ...rules, before: baseline.mean, after: candidate.mean, ...compare(candidate, baseline, draws) };
  });
  // Rows follow the order of the same tables in summarizeStudy.
  return {
    strategies,
    routes: combinations.filter((r) => r.route === "explore").map((r) => change(r, { ...r, route: "rush" })),
    trainings: trainingMatches.map(({ a, b, ...fixed }) => change({ ...fixed, training: a }, { ...fixed, training: b })),
    recoveries: combinations.filter((r) => r.recovery === "restore").map((r) => change(r, { ...r, recovery: "save" })),
    comparisons: controls.flatMap((rules) => encounterPairs.map(({ a, b }) => change({ ...rules, encounter: a }, { ...rules, encounter: b }))),
  };
}
