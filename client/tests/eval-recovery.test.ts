import { expect, it } from "vitest";
import { chartSeed, gameSeed } from "@/eval/batch";
import { playCrossing, type Trial } from "@/eval/play";
import { player } from "@/eval/reference";
import { runTrial } from "@/eval/runner";
import { ENCOUNTERS, RECOVERIES, ROUTES, TRAININGS, runStudy, studyOptions } from "@/eval/study";
import { RELINQUISH_PRICE, RESTORE_HEALTH, restorePrice } from "@/game/crossing";
import { beginRun, MAPS_PER_RUN } from "@/game/run";
import { createStubPrince } from "./fixtures";

it("saves or buys full restores until the shared release at VII", () => {
  const prince = createStubPrince();
  const run = beginRun(42);
  run.light = 3 * restorePrice(0);
  run.gains.Moon.testimony = 12;
  run.state.Saturn.tension = 2 * RESTORE_HEALTH + 1;
  expect(playCrossing(prince, run, "save")).toEqual(run);
  const restored = playCrossing(prince, run, "restore");
  expect(restored.light).toBe(restorePrice(0));
  expect(restored.state.Saturn.tension).toBe(1);
  run.mapsCompleted = MAPS_PER_RUN - 1;
  for (const recovery of RECOVERIES) {
    expect(playCrossing(prince, run, recovery).light).toBe(run.light + RELINQUISH_PRICE);
  }
});

it.each([false, true])("pairs every strategy on the same start with draft houses set to %s", (draftHouses) => {
  const defaults = studyOptions();
  const seed = defaults.seeds[0]!;
  const options = { ...defaults, seeds: [seed], charts: 1, games: 1 };
  const start = runStudy(options, () => {}, draftHouses)[0]![0]!;
  const trial: Trial = {
    chartSeed: chartSeed(seed, 0), gameSeed: gameSeed(seed, 0, 0),
    strategy: "light-encounters", strategySeed: 0,
  };
  for (const encounter of ENCOUNTERS) {
    for (const recovery of RECOVERIES) {
      for (const training of TRAININGS) {
        for (const route of ROUTES) {
          const { summary, steps } = runTrial(trial, player(encounter, training, route, draftHouses), { recovery, matchedArrivals: true });
          const result = start[encounter][recovery][training][route];
          expect(result).toMatchObject({ light: summary.light, mapsCompleted: summary.mapsCompleted });
          const { earnings, releases, fees, restores } = result;
          const crossings = steps.filter((s) => s.kind === "crossing");
          expect(releases).toBe(crossings.find((s) => s.map === MAPS_PER_RUN)?.lightDelta ?? 0);
          expect(restores).toBe(crossings.filter((s) => s.map < MAPS_PER_RUN).reduce((sum, s) => sum - s.lightDelta, 0));
          expect(earnings).toBe(steps.reduce((sum, s) => s.kind === "turn" ? sum + s.lightGain : sum, 0));
          expect(earnings + releases - fees - restores).toBe(summary.light);
        }
      }
    }
  }
});
