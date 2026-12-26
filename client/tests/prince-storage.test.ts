import { achievementBit, MARK } from "@/data/achievements";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { beginRun, MAPS_PER_RUN } from "@/game/run";
import { runChart } from "@/game/chart";
import { resolveTurn } from "@/game/turn";
import { loadPrince, savePrince } from "@/state/prince";
import { getScenario } from "@/data/narrative-scenarios";
import { beginRelationalEncounter, beginNarrativeEncounter } from "@/game/encounter";
import { resolveNarrative } from "@/game/narrative";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { createStubPrince } from "./fixtures";

describe("Prince storage", () => {
  beforeEach(() => localStorage.clear());

  it("keeps draft play and resets separate from the regular Prince and legacy saves", async () => {
    const regular = createStubPrince();
    savePrince(regular);
    localStorage.setItem("sp:prince:v7", "legacy");

    history.replaceState(null, "", "/draft/play");
    vi.resetModules();
    const draft = await import("@/state/prince");
    history.replaceState(null, "", "/");

    expect(draft.loadPrince()).toBeNull();
    const prince = createStubPrince({ seed: 8, runs: [beginRun(8)] });
    draft.savePrince(prince);
    expect(draft.loadPrince()).toEqual(prince);
    draft.clearPrince();
    expect(draft.loadPrince()).toBeNull();
    expect(localStorage.getItem("sp:prince:v7")).toBe("legacy");
    expect(loadPrince()).toEqual(regular);
  });

  it("discards pre-Light v2 state", () => {
    localStorage.setItem("sp:prince:v2", JSON.stringify({ runs: [{ distance: 42 }] }));

    expect(loadPrince()).toBeNull();
    expect(localStorage.getItem("sp:prince:v2")).toBeNull();
  });

  it("discards v3 tree state without migrating alpha Princes", () => {
    localStorage.setItem("sp:prince:v3", JSON.stringify({ runs: [{ encounter: { treeId: "old", currentNodeId: "step-two" } }] }));
    expect(loadPrince()).toBeNull();
    expect(localStorage.getItem("sp:prince:v3")).toBeNull();
  });

  it("starts fresh instead of loading the retired house-only catalogue", () => {
    localStorage.setItem("sp:prince:v4", JSON.stringify({ runs: [{ encounter: { scenarioId: "livelihood-coin" } }] }));
    expect(loadPrince()).toBeNull();
    expect(localStorage.getItem("sp:prince:v4")).toBeNull();
  });

  it("discards counts that included narrative encounters and the old encounter kinds", () => {
    localStorage.setItem("sp:prince:v5", JSON.stringify({ numEncounters: 32, runs: [] }));
    expect(loadPrince()).toBeNull();
    expect(localStorage.getItem("sp:prince:v5")).toBeNull();
  });

  it("discards v7 saves, whose house encounters name the retired scenes", () => {
    localStorage.setItem("sp:prince:v7", JSON.stringify({ runs: [{ encounter: { scenarioId: "home-libra-mara" } }] }));
    expect(loadPrince()).toBeNull();
    expect(localStorage.getItem("sp:prince:v7")).toBeNull();
  });

  it("restores an unresolved scene and keeps a resolved result from applying twice", () => {
    const prince = createStubPrince();
    const run = beginRun(7);
    const scenario = getScenario("house-02-leo");
    run.state.Moon.tension = 0;
    run.encounter = beginNarrativeEncounter({ run, house: 2, scenarioId: scenario.scenarioId });
    prince.runs = [run];
    savePrince(prince);
    const restored = loadPrince()!;
    expect(restored.runs[0]!.encounter).toEqual(run.encounter);
    const resolved = resolveNarrative(restored.runs[0]!, restored, scenario, "first", { chosen: "Moon" })!;
    savePrince({ ...restored, runs: [resolved] });
    const reloaded = loadPrince()!;
    expect(reloaded.runs[0]!.encounter).toEqual(resolved.encounter);
    expect(reloaded.runs[0]!.state.Moon.tension).toBe(24);
    expect(reloaded.runs[0]!.gains.Moon.resolve).toBe(12);
    expect(resolveNarrative(reloaded.runs[0]!, reloaded, scenario, "first", { chosen: "Moon" })).toBeNull();
  });

  it("rebuilds saved stats while preserving the Other's map bonuses and run progress", () => {
    const prince = createStubPrince();
    prince.achievements |= achievementBit(MARK.firstSteps);
    const run = beginRun(7);
    run.mapsCompleted = 5;
    run.light = 72;
    run.state.Moon.tension = 24;
    run.encounter = beginRelationalEncounter({
      run, opponentSeed: 8, lifetimeRelationalEncounterCount: prince.numRelationalEncounters,
    });
    prince.runs = [run];

    // Simulate a saved chart whose cached stats lack the current field names.
    // Sect luck is saved because individual planet longitudes are not.
    const raw = JSON.stringify(prince, (key, value) =>
      key === "base" || key === "buffs" ? { luck: value.luck } : value,
    );
    localStorage.setItem("sp:prince:v8", raw);

    const restored = loadPrince()!;
    expect(restored).toEqual(prince);
    savePrince(restored);
    expect(loadPrince()).toEqual(prince);
  });

  it("caps saved tension at the current Resolve on both charts", () => {
    const prince = createStubPrince();
    const run = beginRun(7);
    run.light = 72;
    const encounter = beginRelationalEncounter({
      run, opponentSeed: 8, lifetimeRelationalEncounterCount: prince.numRelationalEncounters,
    });
    run.state.Moon.tension = 180;
    encounter.opponentState.Moon.tension = 180;
    run.encounter = encounter;
    prince.runs = [run];
    savePrince(prince);

    const restored = loadPrince()!;
    const savedRun = restored.runs[0]!;
    expect(savedRun.state.Moon.tension).toBe(getEffectiveStatsFromPlacement(restored.chart.planets.Moon).resolve);
    const savedEncounter = savedRun.encounter;
    if (savedEncounter?.kind !== "relational") throw new Error("Expected a saved relational encounter");
    expect(savedEncounter.opponentState.Moon.tension)
      .toBe(getEffectiveStatsFromPlacement(savedEncounter.opponentChart.planets.Moon).resolve);
    expect(savedRun.light).toBe(72);
  });

  it("keeps an old encounter playable when both charts' maximum Health shrinks", () => {
    const prince = createStubPrince({ numRelationalEncounters: 0 });
    const run = beginRun(7);
    const encounter = beginRelationalEncounter({ run, opponentSeed: 8, lifetimeRelationalEncounterCount: 0 });
    run.encounter = encounter;
    // Only the Moon is unlocked. The player has a Health gain and one point left.
    prince.chart.planets.Moon.base.resolve = 48;
    run.gains.Moon.resolve = 12;
    run.state.Moon.tension = getEffectiveStatsFromPlacement(runChart(prince.chart, run).planets.Moon).resolve - 1;
    const other = encounter.opponentChart.planets.Moon;
    const halfHealth = encounter.opponentState.Moon.tension;
    other.base.resolve = 48;
    encounter.opponentState.Moon.tension = getEffectiveStatsFromPlacement(other).resolve / 2;
    savePrince({ ...prince, runs: [run] });

    const restored = loadPrince()!;
    const active = restored.runs[0]!;
    const player = runChart(restored.chart, active).planets.Moon;
    expect(active.state.Moon.tension).toBe(getEffectiveStatsFromPlacement(player).resolve - 1);
    expect(active.encounter).toMatchObject({ opponentState: { Moon: { tension: halfHealth } } });
    expect(resolveTurn(active, restored.chart, "Moon", "Testimony", () => 0)).not.toBeNull();
    savePrince(restored);
    expect(loadPrince()).toEqual(restored);
  });

  it("round-trips historical and active Light state", () => {
    const prince = createStubPrince();
    const historical = { ...beginRun(6), light: 36, mapsCompleted: MAPS_PER_RUN };
    const active = { ...beginRun(7), light: 72 };
    prince.runs = [historical, active];
    prince.achievements |= achievementBit(MARK.firstSteps) | achievementBit(MARK.farShore);

    savePrince(prince);

    const raw = localStorage.getItem("sp:prince:v8");
    expect(raw).toContain('"light":36');
    expect(raw).toContain('"light":72');
    expect(raw).not.toContain('"distance"');
    expect(loadPrince()).toEqual(prince);
  });
});
