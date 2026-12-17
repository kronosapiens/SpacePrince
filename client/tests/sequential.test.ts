import { describe, expect, it } from "vitest";
import { beginRun } from "@/game/run";
import { beginRelationalEncounter } from "@/game/encounter";
import { isCombusted } from "@/game/combust";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { resolveTurn } from "@/game/turn";
import { createStubPrince } from "./fixtures";
import type { RelationalEncounter, Run } from "@/game/types";

function setup(opponentSeed = 99) {
  const prince = createStubPrince({ seed: 7 });
  const run = beginRun(42);
  const enc = beginRelationalEncounter({
    run,
    opponentSeed,
    lifetimeRelationalEncounterCount: prince.numRelationalEncounters,
  });
  const r: Run = { ...run, encounter: enc };
  return { prince, run: r };
}

describe("sequential resolution — preemption", () => {
  it("rejects a planet already at zero Health without spending a turn", () => {
    const { prince, run } = setup();
    run.state.Mars.tension = getEffectiveStatsFromPlacement(prince.chart.planets.Mars).resolve;
    expect(resolveTurn(run, prince.chart, "Mars", "Affliction", () => 0)).toBeNull();
  });

  it("the Other's Damage that combusts your acting planet in phase 1 zeroes your phase-2 action", () => {
    const { prince, run } = setup();
    const enc = run.encounter as RelationalEncounter;
    // Park your acting planet one point under its Resolve — any Damage combusts
    // it (tension caps at Resolve, §10).
    run.state.Mars.tension = getEffectiveStatsFromPlacement(prince.chart.planets.Mars).resolve - 1;
    enc.opponentActions[enc.turnIndex] = "Affliction";

    // Resolution is deterministic (§7) — rng only feeds the next-turn draw.
    const result = resolveTurn(run, prince.chart, "Mars", "Affliction", () => 0)!;
    expect(isCombusted(prince.chart.planets.Mars, result.run.state.Mars)).toBe(true);
    expect(result.log.playerCombust).toBe(true);
    // Preempted: your action outputs nothing, so the Other's chart is untouched.
    expect(result.log.opponentDelta).toBe(0);
    expect(result.encounter.opponentState).toEqual(enc.opponentState);
  });

  it("without a phase-1 combust, your action still lands on the Other", () => {
    const { prince, run } = setup();
    const enc = run.encounter as RelationalEncounter;
    const active = "Saturn";
    enc.sequence[enc.turnIndex] = active;
    enc.opponentState[active].tension = 0;
    enc.opponentActions[enc.turnIndex] = "Affliction";

    // A clean Mars withstands the Other's Damage and still acts.
    const result = resolveTurn(run, prince.chart, "Mars", "Affliction", () => 0.99)!;
    expect(isCombusted(prince.chart.planets.Mars, result.run.state.Mars)).toBe(false);
    expect(result.log.opponentDelta).toBeGreaterThan(0);
  });

  it("tension caps at Resolve — the finishing blow applies only the remainder", () => {
    const { prince, run } = setup();
    const enc = run.encounter as RelationalEncounter;
    const active = enc.sequence[enc.turnIndex]!;
    const resolve = getEffectiveStatsFromPlacement(enc.opponentChart.planets[active]).resolve;
    enc.opponentState[active].tension = resolve - 1;

    const result = resolveTurn(run, prince.chart, "Mars", "Affliction", () => 0)!;
    expect(result.encounter.opponentState[active].tension).toBe(resolve);
    expect(
      isCombusted(enc.opponentChart.planets[active], result.encounter.opponentState[active]),
    ).toBe(true);
    // Mars swings for its full stat, but only the last point applies (§8, §10).
    expect(result.log.opponentDelta).toBe(1);
  });
});
