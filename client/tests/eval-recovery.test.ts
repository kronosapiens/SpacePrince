import { describe, expect, it } from "vitest";
import { referenceCrossing } from "@/eval/play";
import { RELINQUISH_PRICE, RESTORE_HEALTH, restorePrice } from "@/game/crossing";
import { getEffectiveStats } from "@/game/relational";
import { beginRun, MAPS_PER_RUN } from "@/game/run";
import { createStubPrince } from "./fixtures";

describe("reference Crossing decisions", () => {
  const prince = createStubPrince();

  it("funds a revival before a larger wound, releasing Healing before Damage", () => {
    const run = beginRun(42);
    run.light = restorePrice(0) - 2 * RELINQUISH_PRICE;
    run.gains.Mercury.affliction = 12;
    run.gains.Venus.testimony = 12;
    run.gains.Sun.testimony = 12;
    const moon = getEffectiveStats(prince.chart, "Moon").resolve;
    run.state.Moon.tension = moon;
    run.state.Saturn.tension = moon + 1;
    const next = referenceCrossing(prince, run);
    expect(next.light).toBe(0);
    expect(next.state.Moon.tension).toBe(moon - RESTORE_HEALTH);
    expect(next.state.Saturn.tension).toBe(moon + 1);
    expect(next.gains.Mercury.affliction).toBe(12);
    expect(next.gains.Venus.testimony + next.gains.Sun.testimony).toBe(0);
  });

  it("covers only the remaining useful restores on I and II, preserving normal spending and sales", () => {
    for (const mapsCompleted of [0, 1, 2]) {
      const run = { ...beginRun(42), mapsCompleted, light: restorePrice(mapsCompleted) - RELINQUISH_PRICE };
      run.gains.Moon.testimony = 12;
      run.gains.Venus.affliction = 12;
      run.state.Saturn.tension = RESTORE_HEALTH * 2 + 1;
      run.state.Jupiter.tension = RESTORE_HEALTH;
      const paid = referenceCrossing(prince, run);
      expect(paid.state.Saturn.tension).toBe(RESTORE_HEALTH + 1);
      expect(paid.gains.Venus.affliction).toBe(12);
      const covered = referenceCrossing(prince, run, "cover");
      expect(covered.gains).toEqual(paid.gains);
      expect(covered.light).toBe(paid.light);
      expect(covered.state.Saturn.tension).toBe(mapsCompleted < 2 ? 1 : RESTORE_HEALTH + 1);
      expect(covered.state.Jupiter.tension).toBe(mapsCompleted < 2 ? 0 : RESTORE_HEALTH);
    }
  });

  it("skips recovery and early trades while keeping the final release", () => {
    const run = beginRun(42);
    run.light = restorePrice(0) - RELINQUISH_PRICE;
    run.gains.Moon.testimony = 12;
    run.state.Venus.tension = RESTORE_HEALTH;
    expect(referenceCrossing(prince, run, "skip")).toEqual(run);
    run.mapsCompleted = MAPS_PER_RUN - 1;
    expect(referenceCrossing(prince, run, "skip").light).toBe(run.light + RELINQUISH_PRICE);
  });
});
