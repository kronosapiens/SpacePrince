import { describe, expect, it } from "vitest";
import { HOUSE_OFFERS, RESPONSES } from "@/data/house-offers";
import { HOUSES } from "@/data/houses";
import { getScenario, NARRATIVE_SCENARIOS, pickScenario } from "@/data/narrative-scenarios";
import { SIGNS, UNLOCK_THRESHOLDS } from "@/game/data";
import { houseVisit } from "@/game/narrative";
import {
  BASE_PRINCE, CATALOGUE_STATES, catalogueState, chartFor, narrativeOutcomes, stateFor,
} from "./narrative-catalogue-fixtures";

describe("narrative catalogue", () => {
  it("holds three scenes per house and sign with a line for each response, including Joy where available", () => {
    expect(NARRATIVE_SCENARIOS).toHaveLength(432);
    for (const { num, joy } of HOUSES) {
      const row = HOUSE_OFFERS[num - 1]!;
      expect(!!row.joy).toBe(!!joy);
      expect(Object.keys(row.offers)).toEqual(RESPONSES);
      for (const sign of SIGNS) {
        const scenes = [0, 1 / 3, 2 / 3].map((roll) => pickScenario(num, sign, () => roll));
        expect(new Set(scenes.map((scene) => scene.text)).size).toBe(3);
        expect(scenes[0]).toBe(getScenario(`house-${String(num).padStart(2, "0")}-${sign.toLowerCase()}`));
        for (const scene of scenes) {
          const id = scene.scenarioId;
          expect(getScenario(id)).toBe(scene);
          expect(scene).toMatchObject({ house: num, sign });
          expect(scene.text.trim(), id).not.toBe("");
          expect(scene.text.length, id).toBeLessThanOrEqual(172);
          expect(Object.keys(scene.lines).sort(), id).toEqual(joy ? [...RESPONSES, "joy"] : RESPONSES);
          for (const line of Object.values(scene.lines)) expect(line.trim(), id).not.toBe("");
        }
      }
    }
  });

  it("offers a playable choice at every tier even with no Light", () => {
    for (const scene of NARRATIVE_SCENARIOS) {
      const chart = chartFor(scene, "empty");
      for (const numRelationalEncounters of UNLOCK_THRESHOLDS) {
        const prince = { ...BASE_PRINCE, chart, numRelationalEncounters };
        for (const condition of ["clean", "injured", "near combustion", "one lit"] as const) {
          const run = stateFor(scene, prince, condition, 0);
          const { options } = houseVisit(run, prince)!;
          const label = `${scene.scenarioId}/${numRelationalEncounters}/${condition}`;
          expect(options.some((row) => row.selections.length > 0), label).toBe(true);
        }
      }
    }
  });

  it("resolves every offered selection in the sample states without mutating the visit", () => {
    for (const scene of NARRATIVE_SCENARIOS) for (const sample of CATALOGUE_STATES) {
      const { prince, run } = catalogueState(scene, sample);
      const before = JSON.stringify(run);
      const outcomes = narrativeOutcomes(prince, run);
      const label = `${scene.scenarioId}/${sample.name}`;
      expect(outcomes.length, label).toBeGreaterThan(0);
      for (const { option, joy, after } of outcomes) {
        expect(joy, label).toBe(option.id === "joy");
        expect(after.light, label).toBe(sample.light - (option.offer.lightCost ?? 0));
      }
      expect(JSON.stringify(run), label).toBe(before);
    }
  });
});
