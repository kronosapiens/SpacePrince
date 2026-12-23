import { expect, it } from "vitest";
import { measureStarts, METHOD, score, shortfall, summarizeStudy, TARGETS, targetText, type Goal, type Measurement } from "@/eval/goals";
import { renderEvaluation } from "@/eval/goals-report";
import { emptyMaps, improved, STRATEGIES, studyOptions, type Pair } from "@/eval/study";
import guide from "../../docs/EVALUATION.md?raw";

it("keeps the guide's measures and targets aligned with the executable method", () => {
  expect(guide).toContain(`**v${METHOD} ·`);
  for (const goal of Object.keys(TARGETS) as Goal[]) {
    const { group, label } = TARGETS[goal];
    const rows = guide.split("\n").filter((line) => line.includes(`| ${label} |`));
    expect(rows).toHaveLength(group === "Learning" ? 1 : 2);
    for (const row of rows) expect(row.endsWith(`| ${targetText(goal)} |`)).toBe(true);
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
  const atGoal = (Object.keys(TARGETS) as Goal[]).map((goal): Measurement => {
    const t = TARGETS[goal];
    return { goal, value: "min" in t ? t.min : t.max };
  });
  function distance(changes: Partial<Record<Goal, number>>) {
    return score(atGoal.map(({ goal, value }) => ({ goal, value: changes[goal] ?? value }))).distance;
  }
  expect(distance({})).toBe(0);
  expect(distance({ rulerIV: 65, switched: 75, continued: 45 })).toBeCloseTo(4.22);
  expect(distance({ outscore: 89 })).toBeCloseTo(.39);
});

const outcome = (light: number, mapsCompleted: number) => ({ light, mapsCompleted, relationalTurns: 1 });

const same = Object.fromEntries(STRATEGIES.map((s) => [s, outcome(20, 3)])) as Pair;
const different = { ...same, ruler: outcome(40, 3), simpleRuler: outcome(40, 3), simpleAttack: outcome(10, 2) };

it("uses all starts, counts ties separately from wins and measures the lead that restores explain", () => {
  expect(measureStarts([[same, different]], []).map((m) => [m.goal, m.value])).toEqual([
    ["lightRatio", 2], ["outscore", 50], ["attackIV", 50], ["rulerIV", 100],
    ["covered", 100], ["training", 50], ["planning", 50],
  ]);
  expect(measureStarts([[same]], []).find((m) => m.goal === "covered")!.value).toBeNull();
});

it("resamples whole charts for an interval, leaving out draws with no lead", () => {
  const rows = measureStarts([[different, different], [same, same]], [[0, 0], [0, 1], [1, 1]]);
  const ci = (goal: Goal) => rows.find((r) => r.goal === goal)!.ci;
  // The draws give 100%, 50% and 0%.
  expect(ci("outscore").low).toBeCloseTo(2.5);
  expect(ci("outscore").high).toBeCloseTo(97.5);
  expect(ci("covered")).toEqual({ low: 100, high: 100 });
});

function render(newPrince?: boolean) {
  const options = studyOptions({ newPrince, quick: true });
  const summary = summarizeStudy({ starts: [[same, different], [same, different]], maps: emptyMaps(),
    sequences: [{ switched: true, continued: false }] }, options);
  return renderEvaluation({ method: METHOD, options, revision: "abcdef123", dirty: false, ...summary });
}

it("reports each category once, with every result beside its target", () => {
  expect(render()).toContain([
    "| **Survival** | Attackers who reach map IV | 50% (50–50) | ≤ 30% |",
    "| | Ruler players who reach map IV | 100% (100–100) | ≥ 70% |",
    "| | Lead that comes from affording restores | 100% (100–100) | ≥ 50% |",
    "| **Training** |",
  ].join("\n"));
});

it("reports full charts by default and adds Learning only for new Princes", () => {
  expect(render()).toContain(": full charts");
  expect(render()).not.toContain("Learning");
  expect(render(true)).toContain(": new Princes");
  expect(render(true)).toContain("| **Learning** | Improve after switching to the ruler | 100% (100–100) | ≥ 80% |");
});

it("requires beating the first attempt on both measures in a single later run", () => {
  const first = outcome(120, 2);
  expect([outcome(144, 2), outcome(120, 3)].some((next) => improved(first, next))).toBe(false);
  expect(improved(first, outcome(144, 3))).toBe(true);
});
