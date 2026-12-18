import { afterEach, describe, expect, it } from "vitest";
import { TIMINGS, timings } from "@/svg/timings";
import { resetTuning, setTuning } from "@/svg/tuning";

describe("timings", () => {
  afterEach(resetTuning);

  it("equals the committed values at default tuning", () => {
    expect(timings()).toEqual(TIMINGS);
  });

  it("scales only the group its multiplier names", () => {
    setTuning({ turnDurationScale: 2 });
    const { turn, ...rest } = timings();
    expect(turn).toEqual(
      Object.fromEntries(Object.entries(TIMINGS.turn).map(([key, ms]) => [key, ms * 2])),
    );
    expect(rest).toEqual({
      house: TIMINGS.house, mint: TIMINGS.mint, arrival: TIMINGS.arrival, crossing: TIMINGS.crossing,
      runEnd: TIMINGS.runEnd,
    });
  });
});
