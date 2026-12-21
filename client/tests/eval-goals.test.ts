import { expect, it } from "vitest";
import { measureRoster, METHOD, score, shortfall, TARGETS, targetText, type Goal, type Measurement } from "@/eval/goals";
import { emptyMaps, improved, STRATEGIES, type Pair } from "@/eval/study";
import guide from "../../docs/EVALUATION.md?raw";

it("keeps the guide's objectives and targets aligned with the executable method", () => {
  expect(guide).toContain(`**v${METHOD} ·`);
  const targets = Object.keys(TARGETS) as Goal[];
  for (const goal of targets) {
    const { group, label } = TARGETS[goal];
    expect(guide).toContain(`| ${group} | ${label} | ${targetText(goal)} |`);
  }
});

it("only penalizes shortfalls, including the complementary rate for ceilings", () => {
  expect(shortfall("lightRatio", 2.7)).toBeCloseTo(.1);
  expect(shortfall("lightRatio", 4)).toBe(0);
  expect(shortfall("attackIV", 37)).toBeCloseTo(.1);
  expect(shortfall("continued", 20)).toBe(0);
  expect(shortfall("covered", null)).toBe(1);
  expect(shortfall("planning", -20)).toBe(1);
});

it("accepts the worked trade-off with each objective weighted equally", () => {
  const atGoal = (Object.keys(TARGETS) as Goal[]).flatMap((goal): Measurement[] => {
    const t = TARGETS[goal];
    const value = "min" in t ? t.min : t.max;
    if (t.group === "Learning") return [{ goal, cohort: "sequence", value }];
    return [{ goal, cohort: "full", value }, { goal, cohort: "first", value }];
  });
  function distance(changes: Partial<Record<Goal, number>>) {
    return score(atGoal.map((row) => row.cohort === "first" ? row : { ...row, value: changes[row.goal] ?? row.value })).distance;
  }
  expect(distance({})).toBe(0);
  expect(distance({ rulerIV: 65, switched: 75, continued: 45 })).toBeCloseTo(3.96);
  expect(distance({ outscore: 89 })).toBeCloseTo(.28);
});

const outcome = (light: number, mapsCompleted: number) => ({ light, mapsCompleted, relationalTurns: 1 });

it("uses all starts, counts ties separately from wins and measures the reduction in the survival gap", () => {
  const same = Object.fromEntries(STRATEGIES.map((s) => [s, outcome(20, 3)])) as Pair;
  const different = { ...same, ruler: outcome(40, 3), attack: outcome(10, 2) };
  const { metrics, details } = measureRoster("full", [same, different], emptyMaps());
  expect(metrics.map((m) => [m.goal, m.value])).toEqual([
    ["lightRatio", 2], ["outscore", 50], ["attackIV", 50], ["rulerIV", 100],
    ["covered", 100], ["training", 50], ["planning", 50],
  ]);
  expect(details.gap).toBe(50);
  expect(details.coveredGap).toBe(0);
  expect(measureRoster("first", [same], emptyMaps()).metrics.find((m) => m.goal === "covered")!.value).toBeNull();
});

it("requires beating the first attempt on both measures in a single later run", () => {
  const first = outcome(120, 2);
  expect([outcome(144, 2), outcome(120, 3)].some((next) => improved(first, next))).toBe(false);
  expect(improved(first, outcome(144, 3))).toBe(true);
});
