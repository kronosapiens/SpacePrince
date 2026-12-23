import { quantile, resamples, type Interval } from "./aggregate";
import { STRATEGIES, type MapTotals, type Outcome, type Pair, type StrategyName, type StudyOptions } from "./study";

export const METHOD = 1;
export const TARGETS = {
  lightRatio: { group: "Light", label: "Ruler player's Light vs the attacker's", min: 3 },
  outscore: { group: "Light", label: "Ruler player ends with more Light", min: 90 },
  attackIV: { group: "Survival", label: "Attackers who reach map IV", max: 30 },
  rulerIV: { group: "Survival", label: "Ruler players who reach map IV", min: 70 },
  covered: { group: "Survival", label: "Lead that comes from affording restores", min: 50 },
  training: { group: "Training", label: "Light gained over no training", min: 50 },
  planning: { group: "Training", label: "Light gained over random training", min: 10 },
  switched: { group: "Learning", label: "Improve after switching to the ruler", min: 80 },
  continued: { group: "Learning", label: "Improve while still attacking", max: 40 },
} as const;
export type Goal = keyof typeof TARGETS;
type Group = typeof TARGETS[Goal]["group"];
export interface Measurement { goal: Goal; value: number | null }

export function targetText(goal: Goal): string {
  const limit = TARGETS[goal];
  return ("min" in limit ? "≥ " + limit.min : "≤ " + limit.max) + (goal === "lightRatio" ? "×" : "%");
}

/** Distance below an acceptable minimum. For ceilings, measure the complementary success rate. */
export function shortfall(goal: Goal, value: number | null): number {
  if (value === null) return 1;
  const target = TARGETS[goal];
  const miss = "min" in target ? 1 - value / target.min : 1 - (100 - value) / (100 - target.max);
  return Math.min(1, Math.max(0, miss));
}

/** Give each design objective equal weight, regardless of its number of measurements. */
export function score<M extends Measurement>(measurements: M[]) {
  const groups = new Map<Group, number[]>();
  const rows = measurements.map((row) => {
    const { group } = TARGETS[row.goal];
    const error = shortfall(row.goal, row.value);
    const errors = groups.get(group) ?? [];
    errors.push(error ** 2);
    groups.set(group, errors);
    return { ...row, error };
  });
  const parts = Array.from(groups, ([group, errors]) => ({ group, distance: 100 * Math.sqrt(mean(errors)) }));
  return { distance: Math.sqrt(mean(parts.map((p) => p.distance ** 2))), parts, rows };
}

const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const percent = (a: boolean[]) => 100 * a.filter(Boolean).length / a.length;
const gain = (a: number, b: number) => b > 0 ? 100 * (a - b) / b : null;

interface Totals { sum: number; count: number }
const share = (part: number, whole = 1): Totals => ({ sum: 100 * part, count: whole });
const reachedIV = (run: Outcome) => Number(run.mapsCompleted >= 3);
const lead = (ruler: Outcome, attack: Outcome) => reachedIV(ruler) - reachedIV(attack);

/** Each measure divides one total by another, both added up over games. */
const MEASURES = {
  lightRatio: ({ simpleRuler, simpleAttack }) => ({ sum: simpleRuler.light, count: simpleAttack.light }),
  outscore: ({ simpleRuler, simpleAttack }) => share(Number(simpleRuler.light > simpleAttack.light)),
  attackIV: ({ simpleAttack }) => share(reachedIV(simpleAttack)),
  rulerIV: ({ simpleRuler }) => share(reachedIV(simpleRuler)),
  covered: ({ simpleRuler, simpleAttack, coveredRuler, coveredAttack }) => {
    const paid = lead(simpleRuler, simpleAttack);
    return share(paid - lead(coveredRuler, coveredAttack), paid);
  },
  training: ({ ruler, skip }) => share(ruler.light - skip.light, skip.light),
  planning: ({ ruler, random }) => share(ruler.light - random.light, random.light),
} satisfies Partial<Record<Goal, (pair: Pair) => Totals>>;

const add = (totals: Totals[]) => totals.reduce((t, { sum, count }) => ({ sum: t.sum + sum, count: t.count + count }), { sum: 0, count: 0 });
const divide = ({ sum, count }: Totals) => count > 0 ? sum / count : null;

function interval(values: (number | null)[]): Interval {
  const defined = values.filter((v) => v !== null);
  return { low: quantile(defined, .025), high: quantile(defined, .975) };
}

/** Games on one chart share its strengths, so each resample draws whole charts. */
function estimate<T>(charts: T[][], measure: (game: T) => Totals, draws: number[][]) {
  const totals = charts.map((games) => add(games.map(measure)));
  const resampled = draws.map((draw) => divide(add(draw.map((i) => totals[i]!))));
  return { value: divide(add(totals)), ci: interval(resampled), resampled };
}

export function measureStarts(charts: Pair[][], draws: number[][]) {
  return (Object.keys(MEASURES) as (keyof typeof MEASURES)[])
    .map((goal) => ({ goal, ...estimate(charts, MEASURES[goal], draws) }));
}

function measureLearning(sequences: Study["sequences"], options: StudyOptions) {
  const draws = resamples(sequences.length, options.sequenceSeeds[0]!);
  return (["switched", "continued"] as const)
    .map((goal) => ({ goal, ...estimate(sequences.map((s) => [s]), (s) => share(Number(s[goal])), draws) }));
}

function describeStarts(charts: Pair[][], maps: MapTotals[], draws: number[][]) {
  const strategies = STRATEGIES.map((name) => {
    const runs = charts.flatMap((games) => games.map((p) => p[name]));
    const light = runs.map((r) => r.light);
    const reach = (map: number) => percent(runs.map((r) => r.mapsCompleted >= map - 1));
    return { name, light: mean(light), median: quantile(light, .5), p90: quantile(light, .9),
      turns: quantile(runs.map((r) => r.relationalTurns), .5), reachIV: reach(4), reachVII: reach(7),
      completion: percent(runs.map((r) => r.mapsCompleted === maps.length)),
      openingLoss: percent(runs.map((r) => r.mapsCompleted === 0)) };
  });
  const get = (name: StrategyName) => strategies.find((s) => s.name === name)!;
  const { value, ci } = estimate(charts, ({ ruler }) => ({ sum: ruler.light, count: 1 }), draws);
  const progression = maps.map(({ encounters, light, healthLost }, i) => ({
    map: i + 1, encounters, light: encounters ? light / encounters : null,
    healthLost: encounters ? healthLost / encounters : null,
  }));
  return { light: { value, ci }, strategies, progression,
    gap: get("simpleRuler").reachIV - get("simpleAttack").reachIV,
    coveredGap: get("coveredRuler").reachIV - get("coveredAttack").reachIV,
    recoveryGain: gain(get("ruler").light, get("noRecovery").light) };
}

export interface Study {
  starts: Pair[][];
  maps: MapTotals[];
  sequences: { switched: boolean; continued: boolean }[];
}

export function summarizeStudy({ starts, maps, sequences }: Study, options: StudyOptions) {
  const draws = resamples(starts.length, options.seeds[0]!);
  const estimates = [...measureStarts(starts, draws), ...(options.newPrince ? measureLearning(sequences, options) : [])];
  const { distance, parts, rows } = score(estimates.map(({ resampled, ...row }) => row));
  const distances = draws.map((_, i) => score(estimates.map((row) => ({ ...row, value: row.resampled[i] ?? null }))).distance);
  return { distance: { value: distance, ci: interval(distances), parts }, rows, detail: describeStarts(starts, maps, draws) };
}
