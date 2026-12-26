import { progressionMarks } from "@/game/achievements";
import type { Chart, Prince, SideState } from "@/game/types";
import { refreshChartStats, runChart } from "@/game/chart";
import { getEffectiveStats } from "@/game/relational";
import { PLANETS } from "@/game/data";
import { DRAFT_HOUSES } from "@/routes";

// v8: a house encounter names one of the 144 house–sign scenes.
const PRINCE_KEY = DRAFT_HOUSES ? "sp:prince:draft:v8" : "sp:prince:v8";
// Obsolete prototype shapes; cleared on first load (no migration).
const LEGACY_KEYS = ["sp:profile:v1", "sp:run:v1", "sp:prince:v1", "sp:prince:v2", "sp:prince:v3", "sp:prince:v4", "sp:prince:v5", "sp:prince:v6", "sp:prince:v7"];

function restoreTension(saved: Chart, current: Chart, state: SideState): void {
  for (const planet of PLANETS) {
    const max = getEffectiveStats(current, planet).resolve;
    const { base, buffs } = saved.planets[planet];
    const oldMax = base?.resolve === undefined || buffs.resolve === undefined
      ? max : getEffectiveStats(saved, planet).resolve;
    // A smaller maximum must leave a previously lit planet at least one point.
    const { tension } = state[planet];
    state[planet].tension = Math.min(max, oldMax > max ? Math.floor(tension * max / oldMax) : tension);
  }
}

export function loadPrince(): Prince | null {
  try {
    if (!DRAFT_HOUSES) {
      for (const k of LEGACY_KEYS) localStorage.removeItem(k);
    }
    const raw = localStorage.getItem(PRINCE_KEY);
    if (!raw) return null;
    const prince = JSON.parse(raw) as Prince;
    const saved = prince.chart;
    prince.chart = refreshChartStats(saved);
    for (const run of prince.runs) {
      restoreTension(runChart(saved, run), runChart(prince.chart, run), run.state);
      if (run.encounter?.kind === "relational") {
        const { opponentChart, opponentState } = run.encounter;
        run.encounter.opponentChart = refreshChartStats(opponentChart);
        restoreTension(opponentChart, run.encounter.opponentChart, opponentState);
      }
    }
    const mostMaps = prince.runs.reduce((most, run) => Math.max(most, run.mapsCompleted), 0);
    prince.achievements |= progressionMarks(prince.numRelationalEncounters, mostMaps);
    return prince;
  } catch {
    return null;
  }
}

export function savePrince(prince: Prince): void {
  // The run event log is in-memory only (state.md) — strip it from the persisted
  // copy so reloads start with an empty log.
  const persisted: Prince = {
    ...prince,
    runs: prince.runs.map((r) => ({ ...r, events: [] })),
  };
  localStorage.setItem(PRINCE_KEY, JSON.stringify(persisted));
}

export function clearPrince(): void {
  localStorage.removeItem(PRINCE_KEY);
}
