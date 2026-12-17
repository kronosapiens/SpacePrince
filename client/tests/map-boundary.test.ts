import { expect, it } from "vitest";
import { blankSideState } from "@/game/chart";
import { getEffectiveStats } from "@/game/relational";
import { beginRun, rolloverMap } from "@/game/run";
import { createStubPrince } from "./fixtures";

it("starts a new run at full Health", () => {
  expect(beginRun(7).state).toEqual(blankSideState());
});

it("carries injuries and zero Health across maps even with guaranteed Fortune", () => {
  const { chart } = createStubPrince();
  const run = beginRun(11);
  const maxHealth = getEffectiveStats(chart, "Moon").resolve;
  run.gains.Moon.luck = 120;
  run.state.Moon.tension = maxHealth;
  run.state.Mars.tension = 24;

  const next = rolloverMap(run, 555);
  expect(next.map.seed).toBe(555);
  expect(next.state.Moon.tension).toBe(maxHealth);
  expect(next.state.Mars.tension).toBe(24);
});
