import { quantile } from "./aggregate";
import { ROSTERS, STRATEGIES, type MapTotals, type Pair, type Roster, type StrategyName } from "./study";

export const METHOD = 1;
export const TARGETS = {
  lightRatio: { group: "Light", label: "Ruler / attack mean Light", min: 3 },
  outscore: { group: "Light", label: "Ruler outscores attack", min: 90 },
  attackIV: { group: "Survival", label: "Attack reaches IV", max: 30 },
  rulerIV: { group: "Survival", label: "Ruler reaches IV", min: 70 },
  covered: { group: "Survival", label: "Gap removed by recovery", min: 50 },
  training: { group: "Training", label: "Planned over no training", min: 50 },
  planning: { group: "Training", label: "Planned over random", min: 10 },
  switched: { group: "Learning", label: "Improve after switching", min: 80 },
  continued: { group: "Learning", label: "Improve while attacking", max: 40 },
} as const;
export type Goal = keyof typeof TARGETS;
type Group = typeof TARGETS[Goal]["group"];
export type Measurement = { goal: Goal; cohort: Roster | "sequence"; value: number | null };

export function targetText(goal: Goal): string {
  const limit = TARGETS[goal];
  return ("min" in limit ? "≥" + limit.min : "≤" + limit.max) + (goal === "lightRatio" ? "×" : "%");
}

/** Distance below an acceptable minimum. For ceilings, measure the complementary success rate. */
export function shortfall(goal: Goal, value: number | null): number {
  if (value === null) return 1;
  const target = TARGETS[goal];
  const miss = "min" in target ? 1 - value / target.min : 1 - (100 - value) / (100 - target.max);
  return Math.min(1, Math.max(0, miss));
}

/** Give each design objective equal weight, regardless of its number of measurements. */
export function score(measurements: Measurement[]) {
  const groups = new Map<Group, number[]>();
  const rows = measurements.map(({ goal, cohort, value }) => {
    const { group } = TARGETS[goal];
    const error = shortfall(goal, value);
    const errors = groups.get(group) ?? [];
    errors.push(error ** 2);
    groups.set(group, errors);
    return { goal, cohort, value, error };
  });
  const parts = Array.from(groups, ([group, errors]) => ({ group, distance: 100 * Math.sqrt(mean(errors)) }));
  return { distance: Math.sqrt(mean(parts.map((p) => p.distance ** 2))), parts, rows };
}

const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
const percent = (a: boolean[]) => 100 * a.filter(Boolean).length / a.length;
const gain = (a: number, b: number) => b > 0 ? 100 * (a - b) / b : null;

export function measureRoster(cohort: Roster, pairs: Pair[], maps: MapTotals[]) {
  const strategies = STRATEGIES.map((name) => {
    const runs = pairs.map((p) => p[name]);
    const light = runs.map((r) => r.light);
    const reach = (map: number) => percent(runs.map((r) => r.mapsCompleted >= map - 1));
    return { name, light: mean(light), median: quantile(light, .5), p90: quantile(light, .9),
      turns: quantile(runs.map((r) => r.relationalTurns), .5), reachIV: reach(4), reachVII: reach(7),
      completion: percent(runs.map((r) => r.mapsCompleted === maps.length)),
      openingLoss: percent(runs.map((r) => r.mapsCompleted === 0)) };
  });
  const get = (name: StrategyName) => strategies.find((s) => s.name === name)!;
  const ruler = get("ruler"), attack = get("attack");
  const gap = ruler.reachIV - attack.reachIV;
  const coveredGap = get("coveredRuler").reachIV - get("coveredAttack").reachIV;
  const metrics: Measurement[] = [
    { cohort, goal: "lightRatio", value: attack.light > 0 ? ruler.light / attack.light : null },
    { cohort, goal: "outscore", value: percent(pairs.map((p) => p.ruler.light > p.attack.light)) },
    { cohort, goal: "attackIV", value: attack.reachIV },
    { cohort, goal: "rulerIV", value: ruler.reachIV },
    { cohort, goal: "covered", value: gap > 0 ? 100 * (gap - coveredGap) / gap : null },
    { cohort, goal: "training", value: gain(ruler.light, get("skip").light) },
    { cohort, goal: "planning", value: gain(ruler.light, get("random").light) },
  ];
  const progression = maps.map(({ encounters, light, healthLost }, i) => ({
    map: i + 1, encounters, light: encounters ? light / encounters : null,
    healthLost: encounters ? healthLost / encounters : null,
  }));
  return { metrics, details: { cohort, strategies, gap, coveredGap, recoveryGain: gain(ruler.light, get("noRecovery").light), progression } };
}

export interface Study {
  starts: Record<Roster, Pair[]>[];
  maps: Record<Roster, MapTotals[]>;
  sequences: { switched: boolean; continued: boolean }[];
}

export function summarizeStudy({ starts, maps, sequences }: Study) {
  const results = ROSTERS.map((roster) => measureRoster(roster, starts.flatMap((p) => p[roster]), maps[roster]));
  const overall = score([
    ...results.flatMap((r) => r.metrics),
    { cohort: "sequence", goal: "switched", value: percent(sequences.map((s) => s.switched)) },
    { cohort: "sequence", goal: "continued", value: percent(sequences.map((s) => s.continued)) },
  ]);
  // One mean per chart keeps comparisons paired without storing individual runs.
  const details = results.map(({ details }) => ({
    ...details, chartLight: starts.map((chart) => mean(chart[details.cohort].map((p) => p.ruler.light))),
  }));
  return { ...overall, details };
}
