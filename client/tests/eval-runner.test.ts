import { describe, expect, it } from "vitest";
import { achievementBit, MARK } from "@/data/achievements";
import { runTrial } from "@/eval/runner";
import type { Snapshot, Step, Trial } from "@/eval/play";
import { randomPolicy, type Strategy } from "@/eval/policies";
import { runChart, seededChart } from "@/game/chart";
import { RESTORE_HEALTH, restorePrice } from "@/game/crossing";
import { TERMINAL_NODE_ID } from "@/game/map-gen";
import { getEffectiveStats } from "@/game/relational";
import { PLANETS } from "@/game/data";
import { FIRST_MAP_SEED, MAPS_PER_RUN } from "@/game/run";
import { unlockedPlanets } from "@/game/unlocks";
import type { Chart, PlanetName } from "@/game/types";

const health = (chart: Chart, { gains, tension }: Snapshot, planet: PlanetName) =>
  getEffectiveStats(runChart(chart, { gains }), planet).resolve - tension[planet];
const trial = (chartSeed: number, gameSeed: number, strategySeed = 0, strategy: Strategy = "random"): Trial =>
  ({ chartSeed, gameSeed, strategy, strategySeed });
// Run before any other trial, so replaying them later shows nothing else leaks in.
const strategic = (["survival", "light"] as const).map((s) => runTrial(trial(3, 7, 0, s)));
const batch = [1, 2, 3, 4, 5].flatMap((c) => [1, 2, 3, 4, 5].map((g) => runTrial(trial(c, g))));
const completion = runTrial(trial(1, 2, 0, "survival"));
const progression = runTrial(trial(1, 2), undefined, { startingLifetimeRelationalEncounterCount: 0 });

describe("seeded runner", () => {
  it("opens on the fixed first map and unlocks the Sun just before the first Crossing", () => {
    expect(progression.steps[0]).toMatchObject({ kind: "boundary", map: 1, seed: FIRST_MAP_SEED });
    const crossing = progression.steps.findIndex((s) => s.kind === "crossing" && s.map === 1);
    expect(progression.steps[crossing - 1]).toMatchObject({
      kind: "unlock", planet: "Sun", lifetimeRelationalEncounterCount: 4,
    });
  });

  it("records Fortune on arrival except in draft houses", () => {
    const entries = progression.steps.filter((s) => s.kind === "enter");
    expect(entries[1]).toMatchObject({ encounter: "relational", fortunate: ["Mercury"] });
    expect(entries[2]).toMatchObject({ encounter: "narrative", fortunate: ["Moon", "Mercury"] });
    const draft = runTrial(progression.trial, { ...randomPolicy, draftHouses: true }, { startingLifetimeRelationalEncounterCount: 0 });
    const arrivals = draft.steps.filter((s) => s.kind === "enter");
    expect(arrivals[1]).toEqual(entries[1]);
    expect(arrivals[2]).toMatchObject({ encounter: "narrative", scenarioId: expect.stringMatching(/^draft_/), fortunate: [] });
  });

  it("keeps a mark earned before the last turn of an encounter", () => {
    const { steps, summary } = runTrial(trial(1, 2));
    const heal = steps.findIndex((s) =>
      s.kind === "turn" && s.verb === "Testimony" && s.opponentDelta > 0 && s.opponentCombusts.length > 0,
    );
    expect(steps[heal + 1]?.kind).toBe("turn");
    expect(summary.achievements & achievementBit(MARK.hardKindness)).toBeTruthy();
  });

  it("counts only relational encounters toward lifetime progress", () => {
    const { steps, summary } = progression;
    const entries = steps.filter((s) => s.kind === "enter");
    expect(entries.some((entry) => entry.encounter === "narrative")).toBe(true);
    let count = 0;
    for (const entry of entries) {
      expect(entry.lifetimeRelationalEncounterCount).toBe(count);
      if (entry.encounter === "relational") count++;
    }
    expect(summary.finalLifetimeRelationalEncounterCount).toBe(count);
    expect(runTrial(progression.trial, undefined, { startingLifetimeRelationalEncounterCount: 0 })).toEqual(progression);
  });

  it("keeps the run alive when a new planet unlocks after the last lit planet falls", () => {
    const { steps } = runTrial(trial(1, 11), undefined, { startingLifetimeRelationalEncounterCount: 1 });
    const [house, entered, turn, unlocked, next] = steps.slice(2);
    expect(house).toMatchObject({ kind: "narrative", combusts: ["Mercury"] });
    expect(entered).toMatchObject({ kind: "enter", encounter: "relational", lifetimeRelationalEncounterCount: 1 });
    expect(turn).toMatchObject({ kind: "turn", combusts: ["Moon"] });
    expect(unlocked).toMatchObject({ kind: "unlock", planet: "Venus", lifetimeRelationalEncounterCount: 2, rescuedByUnlock: true });
    expect(next).toMatchObject({ kind: "enter", lifetimeRelationalEncounterCount: 2 });
    expect(unlocked!.light).toBe(turn!.light);
    expect(unlocked!.tension.Venus).toBe(0);
  });

  it("can start the next fresh run at the previous run's final lifetime count", () => {
    const start = progression.summary.finalLifetimeRelationalEncounterCount;
    const next = runTrial(trial(1, 2), undefined, { startingLifetimeRelationalEncounterCount: start });
    expect(next.summary.startingLifetimeRelationalEncounterCount).toBe(start);
    expect(next.summary.finalLifetimeRelationalEncounterCount).toBe(start + next.steps.filter((s) => s.kind === "enter" && s.encounter === "relational").length);
    expect(Object.values(next.steps[0]!.tension)).toEqual(PLANETS.map(() => 0));
    expect(Object.values(next.steps[0]!.gains).flatMap(Object.values).every((gain) => gain === 0)).toBe(true);
  });

  it("buys full Restores, keeps gains until the last Crossing and includes Release all in the score", () => {
    const { steps, summary } = completion;
    const crossings = steps.filter((s) => s.kind === "crossing");
    expect(crossings).toHaveLength(MAPS_PER_RUN);
    expect(crossings.some((s) => s.capacityDelta > 0)).toBe(true);
    for (const visit of crossings.slice(0, -1)) {
      expect(visit.lightDelta + (visit.capacityDelta / RESTORE_HEALTH) * restorePrice(visit.map - 1)).toBe(0);
      expect(visit.gains).toEqual(steps[steps.indexOf(visit) - 1]!.gains);
    }
    const last = crossings.at(-1)!;
    expect(last.lightDelta).toBeGreaterThan(0);
    expect(Object.values(last.gains).flatMap(Object.values).every((gain) => gain <= 0)).toBe(true);
    expect(summary).toMatchObject({ terminalKind: "crossing", terminalNodeId: TERMINAL_NODE_ID, light: last.light });
  });

  it("reconciles tension with fielded capacity across encounters, Crossings and unlocks", () => {
    for (const record of [...batch, completion, progression]) {
      const { tension: t, startingLifetimeRelationalEncounterCount: start, finalLifetimeRelationalEncounterCount: end } = record.summary;
      const chart = seededChart(record.trial.chartSeed);
      const capacity = (step: Step, count: number) => unlockedPlanets(count).reduce((sum, planet) =>
        sum + Math.max(0, health(chart, step, planet)), 0);
      expect(t.capacityStart).toBe(capacity(record.steps[0]!, start));
      expect(t.capacityEnd).toBe(capacity(record.steps.at(-1)!, end));
      expect(t.capacityEnd - t.capacityStart).toBe(
        t.relational.eased - t.relational.created + t.narrativeEased - t.narrativeCreated +
        t.narrativeRevivalRecovery + t.resolveGain + t.crossingCapacity + t.unlockCapacity,
      );
    }
    expect([...batch, completion, progression].some((record) => record.summary.tension.resolveGain > 0)).toBe(true);
    expect(progression.summary.tension.unlockCapacity).toBeGreaterThan(0);
  });

  it("replays a trial exactly, whatever ran before it", () => {
    const first = runTrial(trial(3, 7));
    runTrial(trial(3, 7, 1));
    runTrial(trial(4, 2));
    expect(runTrial(trial(3, 7))).toEqual(first);
    for (const record of strategic) expect(runTrial(record.trial)).toEqual(record);
    expect(JSON.parse(JSON.stringify(first))).toEqual(first);
  });

  it("gives every strategy and strategy seed the same maps, indexed by map number", () => {
    const a = runTrial(trial(3, 7, 0)).steps;
    const b = runTrial(trial(3, 7, 1)).steps;
    expect(b).not.toEqual(a);
    const seedByMap = new Map<number, number>();
    for (const steps of [a, b, ...strategic.map((r) => r.steps)]) {
      for (const s of steps) {
        if (s.kind !== "boundary") continue;
        expect(s.seed).toBe(seedByMap.get(s.map) ?? s.seed);
        seedByMap.set(s.map, s.seed);
      }
    }
    expect(seedByMap.size).toBeGreaterThan(1);
  });

  it("plays runs through narrative choices, map boundaries, revival, combustion, and completion", () => {
    const summaries = [...batch, completion].map((r) => r.summary);
    expect(batch.some((r) => r.steps.some((s) => s.kind === "narrative"))).toBe(true);
    expect(batch.some((r) => r.steps.some((s) => s.kind === "boundary" && s.map > 1))).toBe(true);
    expect(summaries.every((s) => s.narrativeRevivals === 0)).toBe(true);
    const crossedFromDark = batch.some(({ steps, trial }) => {
      const chart = seededChart(trial.chartSeed);
      return steps.some((s, i) => s.kind === "crossing" && PLANETS.some((p) =>
        health(chart, steps[i - 1]!, p) === 0 && health(chart, s, p) > 0));
    });
    expect(crossedFromDark).toBe(true);
    expect(summaries.some((s) => s.endReason === "combustion")).toBe(true);
    expect(summaries.some((s) => s.endReason === "completion" && s.mapsCompleted === 7)).toBe(true);
    // Check each action against the actor's Health immediately before the turn.
    const sentDark = batch.flatMap((r) => {
      const chart = seededChart(r.trial.chartSeed);
      return r.steps.filter((s, i) => {
        if (s.kind !== "turn") return false;
        const prev = r.steps[i - 1]!;
        return health(chart, prev, s.planet) <= 0;
      });
    });
    expect(sentDark).toEqual([]);
    for (const { steps } of batch) {
      expect(Object.values(steps[0]!.tension)).toEqual(PLANETS.map(() => 0));
      steps.forEach((step, i) => {
        if (i && step.kind === "boundary") expect(step.tension).toEqual(steps[i - 1]!.tension);
      });
    }
  });

  it("summarizes what the steps record", () => {
    for (const { trial, steps, summary } of [...batch, completion]) {
      const chart = seededChart(trial.chartSeed);
      const dark = (s: Step, p: PlanetName) => health(chart, s, p) <= 0;
      let combustions = 0, revivals = 0, light = 0;
      steps.forEach((s, i) => {
        const prev = steps[i - 1];
        if (prev && s.kind !== "crossing") for (const p of PLANETS) {
          if (!dark(prev, p) && dark(s, p)) combustions++;
          if (dark(prev, p) && !dark(s, p)) revivals++;
        }
        if (s.kind === "turn") light += s.lightGain;
        if (s.kind === "narrative" || s.kind === "crossing") light += s.lightDelta;
      });
      // An encounter counts once survived: a run that combusts leaves its last one out.
      const kinds = steps.flatMap((s) => (s.kind === "enter" ? [s.encounter] : []));
      const fatal = summary.endReason === "combustion" ? kinds.at(-1) : undefined;
      const survived = (kind: string) => kinds.filter((k) => k === kind).length - (kind === fatal ? 1 : 0);
      expect({ combustions, revivals, light, relational: survived("relational"), narrative: survived("narrative") }).toEqual({
        combustions: summary.combustions,
        revivals: summary.narrativeRevivals,
        light: summary.light,
        relational: summary.relationalEncounters,
        narrative: summary.narrativeEncounters,
      });
    }
  });

  it("ends a run whose planets all combust before the relational encounter's last turn", () => {
    const lastEntry = (r: (typeof batch)[number]) => r.steps.map((s) => s.kind).lastIndexOf("enter");
    // Relational encounter length is the map number; the run ended with turns left.
    const record = batch.find((r) =>
      r.steps.at(-1)!.kind === "turn" && r.steps.length - 1 - lastEntry(r) < r.summary.terminalMap,
    )!;
    const entry = lastEntry(record);
    const last = record.steps.at(-1)!;
    const chart = seededChart(record.trial.chartSeed);
    expect(PLANETS.every((p) => health(chart, last, p) <= 0)).toBe(true);
    expect(record.summary.endReason).toBe("combustion");
    // The summary alone names the encounter and the choice the run ended on.
    const entered = record.steps[entry]!;
    if (entered.kind !== "enter" || entered.encounter !== "relational" || last.kind !== "turn") throw new Error("Expected a relational ending");
    expect(record.summary).toMatchObject({ terminalRuler: entered.ruler, lastPlanet: last.planet, lastVerb: last.verb });
  });
});
