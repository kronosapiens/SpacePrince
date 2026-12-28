import { describe, expect, it } from "vitest";
import { deriveStatTable, getEffectiveStatsFromPlacement } from "@/game/relational";
import { seededChart } from "@/game/chart";
import { PLANETS } from "@/game/data";

// The study table teaches the derivation, so it must be honest: core + placement
// has to sum back to each row's total, across every chart, and the operational
// read-outs must match the rules they translate.
describe("deriveStatTable", () => {
  it("core + placement sums to each row total, every placement", () => {
    for (let seed = 0; seed < 40; seed++) {
      const chart = seededChart(seed);
      for (const planet of PLANETS) {
        for (const row of deriveStatTable(chart.planets[planet]).rows) {
          expect(row.core + row.placement).toBe(row.total);
        }
      }
    }
  });

  it("each figure in the panel matches its study row", () => {
    for (let seed = 0; seed < 20; seed++) {
      const chart = seededChart(seed);
      for (const planet of PLANETS) {
        const placement = chart.planets[planet];
        const table = deriveStatTable(placement);
        expect(Object.fromEntries(table.rows.map(row => [row.key, row.total]))).toEqual(table.totals);
      }
    }
  });

  it("read-outs still match the rules they display", () => {
    for (let seed = 0; seed < 20; seed++) {
      const chart = seededChart(seed);
      for (const planet of PLANETS) {
        const placement = chart.planets[planet];
        const table = deriveStatTable(placement);
        expect(table.totals).toEqual(getEffectiveStatsFromPlacement(placement));
      }
    }
  });

  it("shows all four stats in steps of 12", () => {
    for (let seed = 0; seed < 40; seed++) {
      const chart = seededChart(seed);
      for (const planet of PLANETS) {
        for (const row of deriveStatTable(chart.planets[planet]).rows) {
          expect(row.core % 12).toBe(0);
          expect(row.placement % 12).toBe(0);
          expect(row.total % 12).toBe(0);
        }
      }
    }
  });
});
