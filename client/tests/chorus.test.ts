import { describe, expect, it } from "vitest";
import { CHORUS, chorusRuler, selectChorusPassage } from "@/data/chorus";
import { PLANETS } from "@/game/data";
import { chartRuler } from "@/game/chart";
import { beginNarrativeEncounter, beginRelationalEncounter } from "@/game/encounter";
import { beginRun } from "@/game/run";
import { createStubPrince } from "./fixtures";

describe("planetary chorus", () => {
  it("imports a nonempty, attributed catalogue for every planet", () => {
    for (const planet of PLANETS) {
      expect(CHORUS[planet].length).toBeGreaterThan(0);
      for (const passage of CHORUS[planet]) {
        for (const field of [passage.text, passage.author, passage.source]) expect(field.trim()).not.toBe("");
        expect(new URL(passage.source_url).protocol).toMatch(/^https?:$/);
      }
    }
  });

  it("selects uniformly and permits repeats", () => {
    for (const planet of PLANETS) {
      const pool = CHORUS[planet];
      pool.forEach((passage, i) => {
        const draw = () => (i + 0.5) / pool.length;
        const selected = selectChorusPassage(planet, draw);
        expect(selected.text).toBe(passage.text);
        expect(selectChorusPassage(planet, draw)).toEqual(selected);
      });
    }
  });

  it("uses the Other's chart ruler for meetings and the Prince's house ruler for scenes", () => {
    const { chart } = createStubPrince();
    chart.ascendantSign = "Aquarius";
    const run = beginRun(42);
    const meeting = beginRelationalEncounter({ run, opponentSeed: 99, lifetimeRelationalEncounterCount: 64 });
    const scene = beginNarrativeEncounter({ run, house: 6, scenarioId: "test" });
    expect(chorusRuler(meeting, chart)).toBe(chartRuler(meeting.opponentChart));
    expect(chorusRuler(scene, chart)).toBe("Moon");
  });
});
