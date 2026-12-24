import { expect, it } from "vitest";
import { compareStudies, METHOD, summarizeStudy } from "@/eval/goals";
import { renderComparison, renderEvaluation, type Report } from "@/eval/goals-report";
import type { Outcome, Start, Study } from "@/eval/study";

function game(aggressive: number, greedy: number, maps: number, releases = 0): Start {
  const outcome = (light: number, mapsCompleted: number): Outcome =>
    ({ light, mapsCompleted, earnings: light, releases: 0, fees: 0, restores: 0 });
  const routes = (explore: Outcome) => ({ rush: outcome(48, 7), explore });
  const restores = maps > 0 ? 48 : 0;
  const fees = 12;
  const scores = (save: number, light: number) => ({
    save: { skip: routes(outcome(24, 0)), train: routes(outcome(save, 0)) },
    restore: {
      skip: routes(outcome(36, 1)),
      train: routes({ light, mapsCompleted: maps, earnings: light + fees + restores - releases, fees, restores, releases }),
    },
  });
  return {
    aggressive: scores(24, aggressive),
    greedy: scores(12, greedy),
    cautious: scores(0, 24),
    defensive: scores(12, 12),
  };
}

function report(starts: Study): Report {
  const options = { newPrince: false, seeds: [1, 2], charts: 1, games: 2 };
  return { method: METHOD, options, revision: "fixture", dirty: false, starts, summary: summarizeStudy(starts, options) };
}

const after = report([[game(36, 48, 0), game(48, 48, 3)], [game(12, 12, 6), game(24, 72, 7, 12)]]);

it("averages Light over all starts and separates a loss on the seventh map from finishing it", () => {
  expect(after.summary.strategies).toHaveLength(32);
  expect(after.summary.strategies).toContainEqual({
    encounter: "greedy", recovery: "restore", training: "train", route: "explore", light: 45,
    mapsCompleted: 4, completed: [25, 0, 0, 25, 0, 0, 25, 25], earnings: 90, releases: 3, fees: 12, restores: 36,
  });
  const markdown = renderEvaluation(after);
  expect(markdown).toContain("| restore | train | explore | 30.0 (4.00) | 45.0 (4.00) | 24.0 (4.00) | 12.0 (4.00) |");
  expect(markdown).toContain("| greedy | restore | train | explore | 4.00 | 25.0% | 0.0% | 0.0% | 25.0% | 0.0% | 0.0% | 25.0% | 25.0% |");
  expect(markdown).toContain("| greedy | restore | train | explore | 90.0 | 3.0 | 12.0 | 36.0 | 45.0 |");
});

it("varies route, training and recovery one at a time", () => {
  const { routes, trainings, recoveries } = after.summary;
  expect(routes).toHaveLength(16);
  expect(routes).toContainEqual({
    encounter: "greedy", recovery: "restore", training: "train", explore: 45, rush: 48, ratio: 0.9375, higher: 25, tied: 50,
    difference: { mean: -3, ci: { low: -6, high: 0 } },
  });
  expect(trainings).toHaveLength(16);
  expect(trainings).toContainEqual({
    encounter: "greedy", recovery: "restore", route: "explore", train: 45, skip: 36, ratio: 1.25, higher: 75, tied: 0,
    difference: { mean: 9, ci: { low: 6, high: 12 } },
  });
  expect(recoveries).toHaveLength(16);
  expect(recoveries).toContainEqual({
    encounter: "greedy", training: "train", route: "explore", save: 12, restore: 45, ratio: 3.75, higher: 75, tied: 25,
    difference: { mean: 33, ci: { low: 30, high: 36 } },
  });
  expect(renderEvaluation(after)).toContain("| cautious | train | explore | 24.0 | 0.0 | n/a | 100.0% |");
});

it("pairs encounters under the same rules and resamples whole charts", () => {
  const { comparisons } = after.summary;
  expect(comparisons).toHaveLength(48);
  const keys = comparisons.map(({ recovery, training, route, a, b }) => [recovery, training, route, ...[a, b].sort()].join("/"));
  expect(new Set(keys).size).toBe(48);
  // With Restore, Train and Explore, Greedy gains 12 and 0 on one chart and 0 and 48 on the other.
  expect(comparisons).toContainEqual({
    recovery: "restore", training: "train", route: "explore", a: "greedy", b: "aggressive", ratio: 1.5, higher: 50, tied: 50,
    difference: { mean: 15, ci: { low: 6, high: 24 } },
  });
});

it("reports relative performance and each combination's paired change between versions", () => {
  const before = report([[game(36, 36, 0), game(48, 84, 1)], [game(12, 0, 4), game(24, 0, 5)]]);
  const changes = compareStudies(before.starts, after.starts, before.options);
  expect(changes.strategies).toHaveLength(32);
  expect(changes.strategies).toContainEqual({
    encounter: "greedy", recovery: "restore", training: "train", route: "explore",
    before: 30, after: 45, ratio: 1.5, higher: 75, tied: 0, difference: { mean: 15, ci: { low: -12, high: 42 } },
  });
  const markdown = renderComparison(before, after);
  expect(markdown).toContain("| greedy | restore | train | 0.63× → 0.94× | +0.31 (-0.25 to +0.88) | 25.0% → 25.0% | 0.0% → 50.0% |");
  expect(markdown).toContain("| greedy | restore | explore | 0.83× → 1.25× | +0.42 (-0.33 to +1.17) | 25.0% → 75.0% | 25.0% → 0.0% |");
  expect(markdown).toContain("| greedy | train | explore | 2.50× → 3.75× | +1.25 (-1.00 to +3.50) | 50.0% → 75.0% | 0.0% → 25.0% |");
  expect(markdown).toContain("| restore | train | explore | greedy | aggressive | 1.00× → 1.50× | +0.50 (-0.29 to +2.33) | 25.0% → 50.0% | 25.0% → 50.0% |");
  expect(markdown).toContain("| greedy | restore | train | explore | 2.50 → 4.00 | 30.0 | 45.0 | 1.50× | 75.0% | 0.0% | +15.0 (-12.0 to +42.0) |");
  // Cautious scores no Light with Save, so neither ratio exists.
  expect(markdown).toContain("| cautious | train | explore | n/a → n/a | n/a |");
});
