import { describe, expect, it } from "vitest";
import { HOUSE_OPTIONS, HOUSES } from "@/data/houses";
import { NARRATIVE_SCENARIOS, pickScenario, SCENARIOS_BY_HOUSE } from "@/data/narrative-scenarios";
import { SIGNS, UNLOCK_THRESHOLDS } from "@/game/data";
import { narrativeContext, previewOption, resolveNarrative, visibleOptions } from "@/game/narrative";
import { BASE_PRINCE, chartFor, stateFor, type Condition, type Occupancy } from "./narrative-catalogue-fixtures";

const CONDITIONS: Condition[] = ["clean", "injured", "near combustion", "one lit"];

describe("narrative catalogue", () => {
  it("holds one scene for each house–sign pair, with a line for each of its house's options and a setting of at most 172 characters", () => {
    expect(NARRATIVE_SCENARIOS).toHaveLength(144);
    expect(new Set(NARRATIVE_SCENARIOS.map((s) => s.scenarioId)).size).toBe(144);
    for (const house of HOUSES) for (const sign of SIGNS) {
      const label = `${house.num}/${sign}`;
      const [scene, ...rest] = SCENARIOS_BY_HOUSE[house.num]!.filter((s) => s.sign === sign);
      expect(rest, label).toEqual([]);
      expect(scene!.text.trim(), label).not.toBe("");
      // 172 characters stands in for three rendered lines on the house screen at 1440×900.
      expect(scene!.text.length, label).toBeLessThanOrEqual(172);
      const row = HOUSE_OPTIONS[house.num - 1]!;
      // The exchange screen supplies a shared Leave line.
      const lines = row.filter((o) => o.exchange);
      expect(Object.keys(scene!.lines).sort(), label).toEqual(lines.map((o) => o.id).sort());
      for (const line of Object.values(scene!.lines)) expect(line.trim(), label).not.toBe("");
      expect(pickScenario(house.num, sign, [scene!.scenarioId], () => 0.5), label).toBe(scene);
    }
  });

  it("gives each house its options in order and keeps amounts on the lattice", () => {
    for (const house of HOUSES) {
      const row = HOUSE_OPTIONS[house.num - 1]!;
      const expected = [1, 5, 6, 10, 11].includes(house.num) ? ["first", "second", "third"] : ["first", "second"];
      expect(row.map((o) => o.id), house.name).toEqual([...expected, "leave"]);
      for (const option of row) {
        expect((option.cost ?? 0) % 12, house.name).toBe(0);
        for (const terms of Object.values(option.exchange ?? {})) {
          for (const amount of Object.values(terms ?? {})) {
            if (typeof amount === "number") expect(Math.abs(amount) % 12, house.name).toBe(0);
          }
        }
      }
    }
  });

  it.each(HOUSES)("$name allows Leave at every unlock tier, at zero Light, in any tension state", (house) => {
    for (const scene of SCENARIOS_BY_HOUSE[house.num]!) {
      for (const occupancy of ["empty", "favorable", "adverse"] as const) {
        const chart = chartFor(scene, occupancy);
        for (const numRelationalEncounters of UNLOCK_THRESHOLDS) {
          const prince = { ...BASE_PRINCE, chart, numRelationalEncounters };
          for (const condition of CONDITIONS) {
            const run = stateFor(scene, prince, condition, 0);
            const offered = visibleOptions(run, narrativeContext(prince, run, scene.house), scene);
            const label = `${scene.scenarioId}/${numRelationalEncounters}/${occupancy}/${condition}`;
            expect(offered.at(-1), label).toEqual({ option: { id: "leave" }, selections: [{}] });
          }
        }
      }
    }
  });

  it.each(HOUSES)("$name commits every offered selection as previewed", (house) => {
    const cases: { occupancy: Occupancy; condition: Condition; light: number; withJoy?: boolean }[] = [
      { occupancy: "empty", condition: "clean", light: 360 },
      { occupancy: "neutral", condition: "injured", light: 24 },
      { occupancy: "favorable", condition: "injured", light: 48 },
      { occupancy: "adverse", condition: "injured", light: 360 },
      { occupancy: "empty", condition: "one lit", light: 360 },
      { occupancy: "balanced", condition: "one lit", light: 360 },
      { occupancy: "empty", condition: "injured", light: 360, withJoy: true },
    ];
    for (const scene of SCENARIOS_BY_HOUSE[house.num]!) {
      const executable = new Set<string>();
      for (const { occupancy, condition, light, withJoy } of cases) {
        const prince = { ...BASE_PRINCE, chart: chartFor(scene, occupancy) };
        const run = stateFor(scene, prince, condition, light);
        if (withJoy && house.joy) run.state[house.joy].tension = 0;
        const ctx = narrativeContext(prince, run, scene.house);
        const before = JSON.stringify(run);
        for (const { option, selections } of visibleOptions(run, ctx, scene)) {
          for (const selection of selections) {
            const label = `${scene.scenarioId}/${option.id}/${occupancy}/${selection.chosen ?? "none"}`;
            expect(Object.keys(selection), label).toHaveLength(option.exchange?.partner ? 2 : option.exchange ? 1 : 0);
            const preview = previewOption(run, ctx, option, selection);
            if (!preview.ok) throw new Error(`${label}: refused`);
            const next = resolveNarrative(run, prince, scene, option.id, selection)!;
            expect(next, label).not.toBeNull();
            expect({ state: next.state, gains: next.gains, light: next.light }, label)
              .toEqual({ state: preview.success.state, gains: preview.success.gains, light: preview.success.light });
            expect(next.light, label).toBeGreaterThanOrEqual(0);
            expect(resolveNarrative(next, prince, scene, option.id, selection), label).toBeNull();
            executable.add(option.id);
          }
        }
        expect(JSON.stringify(run), scene.scenarioId).toBe(before);
      }
      expect([...executable], scene.scenarioId).toEqual(expect.arrayContaining(HOUSE_OPTIONS[house.num - 1]!.map((o) => o.id)));
    }
  });
});
