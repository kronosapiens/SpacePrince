import { describe, expect, it } from "vitest";
import { achievementBit, BRIGHTEST_STAR_LIGHT, MARK, type Achievement } from "@/data/achievements";
import { blankSideState } from "@/game/chart";
import { previewCrossing, RELINQUISH_PRICE, type CrossingVisit } from "@/game/crossing";
import { PLANETS } from "@/game/data";
import { beginRelationalEncounter } from "@/game/encounter";
import { buildMapGraph, TERMINAL_NODE_ID } from "@/game/map-gen";
import { houseVisit, type Choice } from "@/game/narrative";
import { getEffectiveStats } from "@/game/relational";
import { beginRun, enterHouse, enterNode, rolloverMap } from "@/game/run";
import { resolveTurn } from "@/game/turn";
import type { Run } from "@/game/types";
import { princeReducer } from "@/state/prince-reducer";
import { loadPrince, savePrince } from "@/state/prince";
import { createStubPrince } from "./fixtures";

function game(count = 64) {
  let prince = createStubPrince({ numRelationalEncounters: count });
  const { chart } = prince;
  const start = () => {
    prince = princeReducer(prince, { kind: "startRun", run: beginRun(42) })!;
  };
  start();
  const run = () => prince.runs.at(-1)!;
  const commit = (patch: Partial<Run>) => {
    prince = princeReducer(prince, { kind: "commitRun", run: { ...run(), ...patch } })!;
  };
  const other = () => beginRelationalEncounter({ run: run(), opponentSeed: 8, lifetimeRelationalEncounterCount: count });
  const earned = (id: Achievement["id"]) => !!(prince.achievements & achievementBit(id));
  return { chart, run, commit, start, other, earned,
    get prince() { return prince; },
    increment() { prince = princeReducer(prince, { kind: "incrementRelationalEncounters" })!; },
    arrive() {
      commit(enterNode({ run: run(), chart, nodeId: TERMINAL_NODE_ID, lifetimeRelationalEncounterCount: prince.numRelationalEncounters }));
    },
    cross(draft = run()) { commit(rolloverMap(draft, 7)); },
    dismiss() { prince = princeReducer(prince, { kind: "dismissAchievements" })!; },
    reload() { savePrince(prince); prince = loadPrince()!; },
  };
}

describe("earning marks", () => {
  it("keeps an unlock and The Long Way Home through The Crossing, awarding completion only on Continue", () => {
    const g = game(31);
    const encounter = g.other();
    const graph = buildMapGraph(0, { forced: [1, 2, 1, 2, 2] });
    const map = { ...g.run().map, graph, currentNodeId: "6L", visitedNodeIds: graph.nodes.slice(0, -1).map((n) => n.id) };
    g.commit({ map, encounter });
    const cleared = { ...g.run(), encounter: null };
    g.increment();
    g.commit(cleared);
    expect(g.run().pendingAchievements).toBe(achievementBit(MARK.seven));
    g.arrive();
    const arrival = achievementBit(MARK.seven) | achievementBit(MARK.longWayHome);
    expect(g.run().pendingAchievements).toBe(arrival);
    expect(g.prince.numRelationalEncounters).toBe(32);
    g.reload();
    g.cross();
    expect(g.run().pendingAchievements).toBe(arrival | achievementBit(MARK.firstSteps) | achievementBit(MARK.treeOfLife));
    g.dismiss();
    g.commit({});
    expect(g.run().pendingAchievements).toBeUndefined();
    g.start();
    expect(g.earned(MARK.treeOfLife)).toBe(true);
    expect(g.run().achievementProgress).toBeUndefined();
  });

  it("awards The Last Ember when paid healing restores the chart at a later Crossing", () => {
    const g = game();
    const state = blankSideState();
    for (const p of PLANETS.slice(1)) {
      state[p].tension = getEffectiveStats(g.chart, p).resolve;
    }
    g.commit({ state, encounter: g.other() });
    expect(g.earned(MARK.lastEmber)).toBe(false);
    g.reload();
    g.cross();
    expect(g.earned(MARK.lastEmber)).toBe(false);
    g.commit({ light: 360 });
    g.arrive();
    let visit: CrossingVisit = { run: g.run(), relinquished: [] };
    for (const target of PLANETS.slice(1)) {
      visit = previewCrossing(g.prince, visit, { kind: "restore", target })!;
    }
    g.cross(visit.run);
    expect(g.earned(MARK.lastEmber)).toBe(true);
  });

  it("recognizes a single Heal that restores its target and combusts three planets under Saturn", () => {
    const g = game();
    const encounter = g.other();
    encounter.opponentChart.ascendantSign = "Capricorn";
    encounter.sequence = ["Moon"];
    encounter.opponentActions = ["Testimony"];
    encounter.opponentChart.planets.Moon.sign = "Aries";
    encounter.opponentState.Moon.tension = 12;
    for (const p of PLANETS.slice(1, 4)) {
      encounter.opponentChart.planets[p].sign = "Libra";
      encounter.opponentState[p].tension = getEffectiveStats(encounter.opponentChart, p).resolve - 1;
    }
    g.commit({ encounter });
    g.commit(resolveTurn(g.run(), g.chart, "Moon", "Testimony", () => 0)!.run);
    expect(g.earned(MARK.hardKindness)).toBe(true);
    expect(g.earned(MARK.reaper)).toBe(true);
    expect(g.run().achievementProgress?.choseDamage).toBe(false);
  });

  it.each([
    ["Cancer", "opposite", true], // The Moon counts the inverted effect too.
    ["Taurus", "opposite", false], // Venus only counts Healing.
    ["Taurus", "full", false],
    ["Taurus", "healed", true],
  ] as const)("requires seven scoring targets for the Choir (%s rising, Saturn %s)", (sign, saturn, earned) => {
    const g = game();
    const encounter = g.other();
    encounter.opponentChart.ascendantSign = sign;
    const state = blankSideState();
    state.Moon.tension = getEffectiveStats(g.chart, "Moon").resolve - 1;
    encounter.sequence = ["Moon"];
    encounter.opponentActions = ["Testimony"];
    for (const p of PLANETS) {
      encounter.opponentChart.planets[p].sign = "Aries";
      encounter.opponentState[p].tension = 12;
    }
    if (saturn === "full") encounter.opponentState.Saturn.tension = 0;
    if (saturn === "opposite") encounter.opponentChart.planets.Saturn.sign = "Libra";
    g.commit({ encounter, state });
    g.commit(resolveTurn(g.run(), g.chart, "Moon", "Testimony", () => 0)!.run);
    expect(g.run().light).toBeGreaterThan(0);
    expect(g.earned(MARK.wholeChoir)).toBe(earned);
  });

  it("waits for the final turn of Perfect Accord and resets voices at the crossing", () => {
    const g = game();
    const encounter = g.other();
    encounter.opponentChart.ascendantSign = "Aries";
    encounter.sequence = PLANETS;
    encounter.opponentActions = PLANETS.map(() => "Testimony");
    for (const p of PLANETS) {
      encounter.opponentChart.planets[p].base.resolve = 1200;
      encounter.opponentChart.planets[p].sign = "Aries";
    }
    g.commit({ encounter });
    for (const p of PLANETS) {
      expect(g.earned(MARK.perfectAccord)).toBe(false);
      g.commit(resolveTurn(g.run(), g.chart, p, "Affliction", () => 0.999)!.run);
    }
    expect(g.earned(MARK.perfectAccord)).toBe(true);
    expect(g.earned(MARK.sevenVoices)).toBe(true);
    g.cross();
    expect(g.run().achievementProgress?.voices).toEqual([]);
    expect(g.run().achievementProgress?.rulers).toEqual(["Mars"]);
  });

  it.each([true, false])("requires a strict reversal and Light from the stronger action (began equal %s)", (equal) => {
    const g = game();
    const { base, buffs } = g.chart.planets.Moon;
    base.affliction = base.testimony + buffs.testimony - buffs.affliction - (equal ? 0 : 12);
    const gains = structuredClone(g.run().gains);
    gains.Moon.affliction = 24;
    const encounter = g.other();
    encounter.opponentChart.ascendantSign = "Aries";
    encounter.opponentActions = ["Testimony"];
    g.commit({ encounter, gains });
    g.commit(resolveTurn(g.run(), g.chart, "Moon", "Affliction", () => 0)!.run);
    expect(g.earned(MARK.changeOfHeart)).toBe(!equal);
  });

  it("tracks distinct house visits, joys and each stat grown even if exchanged later", () => {
    const g = game();
    const visit = (nodeId: string, house: number, id: Choice) => {
      g.commit(enterNode({
        run: g.run(), chart: g.chart, nodeId, forceNarrativeHouse: house,
        lifetimeRelationalEncounterCount: g.prince.numRelationalEncounters,
      }));
      const next = houseVisit(g.run(), g.prince)!.resolve(id, { chosen: "Sun" });
      expect(next).not.toBeNull();
      g.commit(next!);
      g.commit({ encounter: null });
    };
    visit("2C", 1, "C"); // Gain Healing and pay Health while Joy is available.
    visit("3C", 6, "joy"); // Recover and gain Damage.
    visit("4C", 8, "B"); // Exchange the gained Damage for Stamina.
    expect(g.run().gains.Sun.affliction).toBe(0);
    visit("5C", 11, "joy"); // Gain Fortune.
    g.reload();
    expect(g.earned(MARK.philosophersStone)).toBe(true);
    expect(g.earned(MARK.festival)).toBe(false);
    visit("6C", 1, "joy");
    expect(g.earned(MARK.festival)).toBe(true);
    expect(g.earned(MARK.zodiac)).toBe(false);
    for (const house of [2, 3, 4, 5, 7, 9, 10, 12]) g.commit(enterHouse(g.run(), g.chart, house));
    expect(g.earned(MARK.zodiac)).toBe(true);
  });

  it.each([true, false])("waits for map four and reads every outcome for Unscathed (earlier combustion %s)", (loss) => {
    const g = game(0);
    for (let i = 0; i < 3; i++) {
      const encounter = g.other();
      encounter.opponentState.Moon.tension = getEffectiveStats(encounter.opponentChart, "Moon").resolve - 1;
      encounter.opponentActions = ["Testimony"];
      g.commit({ encounter });
      g.commit(resolveTurn(g.run(), g.chart, "Moon", "Affliction", () => 0)!.run);
      g.commit({ encounter: null });
      g.cross();
    }
    expect(g.earned(MARK.conqueror)).toBe(false);
    const outcomes = Object.fromEntries(["2C", "3C", "4C"].map((nodeId) => [nodeId, {
      kind: "relational" as const, nodeId, summary: "", lightDelta: 0, combusts: loss && nodeId === "2C" ? PLANETS.slice(0, 1) : [],
    }]));
    g.commit({ encounter: g.other(), map: { ...g.run().map, outcomes } });
    g.commit(resolveTurn(g.run(), g.chart, "Moon", "Testimony", () => 0)!.run);
    g.cross();
    expect(g.earned(MARK.conqueror)).toBe(true);
    expect(g.earned(MARK.pacifist)).toBe(false);
    expect(g.earned(MARK.devotee)).toBe(true);
    expect(g.earned(MARK.unscathed)).toBe(!loss);
  });

  it("earns The Hermit after two consecutive house-free maps, even across a reload", () => {
    const g = game();
    g.cross();
    const house = { kind: "narrative" as const, nodeId: "2C", summary: "", lightDelta: 0, combusts: [] };
    g.commit({ map: { ...g.run().map, outcomes: { "2C": house } } });
    g.cross();
    g.cross();
    g.reload();
    expect(g.earned(MARK.hermit)).toBe(false);
    g.arrive();
    expect(g.earned(MARK.hermit)).toBe(false);
    g.cross();
    expect(g.earned(MARK.hermit)).toBe(true);
  });

  it("counts a restore against The Ascetic even when multiple releases leave more Light", () => {
    const g = game();
    const sellers = PLANETS.slice(0, 5);
    g.run().state.Moon.tension = 12;
    for (const planet of sellers) g.run().gains[planet].affliction = 12;
    g.arrive();
    let visit: CrossingVisit = { run: g.run(), relinquished: [] };
    for (const planet of sellers) {
      visit = previewCrossing(g.prince, visit, { kind: "relinquish", planet, stat: "affliction" })!;
    }
    visit = previewCrossing(g.prince, visit, { kind: "restore", target: "Moon" })!;
    g.cross(visit.run);
    g.reload();
    expect(g.run().light).toBe(12);
    expect(g.run().state.Moon.tension).toBe(0);
    expect(g.run().gains.Moon.affliction).toBe(0);
    for (let i = 0; i < 6; i++) g.cross();
    expect(g.earned(MARK.ascetic)).toBe(false);
  });

  it("remembers Light spent in a house even after a reload and later gains", () => {
    const g = game();
    const encounter = { kind: "narrative" as const, id: "house", scenarioId: "scene", house: 2, resolved: false };
    g.commit({ light: 48, encounter });
    g.commit({ light: 0, encounter: { ...encounter, resolved: true } });
    g.reload();
    g.commit({ light: BRIGHTEST_STAR_LIGHT - 1, encounter: null });
    for (let i = 0; i < 7; i++) g.cross();
    expect(g.earned(MARK.ascetic)).toBe(false);
    expect(g.earned(MARK.brightestStar)).toBe(false);
  });

  it("recovers known milestones without assuming a clean history for an older save", () => {
    const g = game();
    g.run().mapsCompleted = 3;
    g.reload();
    expect(g.earned(MARK.firstSteps)).toBe(true);
    for (let i = 0; i < 4; i++) g.cross();
    expect(g.earned(MARK.pacifist)).toBe(false);
    expect(g.earned(MARK.ascetic)).toBe(false);
  });

  it("awards completion marks once at the Light threshold", () => {
    const g = game();
    for (let i = 0; i < 6; i++) g.cross();
    g.dismiss();
    g.commit({ light: BRIGHTEST_STAR_LIGHT });
    expect(g.earned(MARK.brightestStar)).toBe(false);
    g.cross();
    for (const mark of [MARK.farShore, MARK.brightestStar, MARK.ascetic, MARK.shepherd]) {
      expect(g.earned(mark)).toBe(true);
    }
  });

  it("uses released Light for The Brightest Star and does not treat a reduced Health cap as a purchase", () => {
    const g = game();
    for (let i = 0; i < 6; i++) g.cross();
    g.run().gains.Moon.resolve = 12;
    g.run().state.Moon.tension = getEffectiveStats(g.chart, "Moon").resolve + 12;
    g.run().light = BRIGHTEST_STAR_LIGHT - RELINQUISH_PRICE;
    g.arrive();
    const released = previewCrossing(g.prince, { run: g.run(), relinquished: [] }, { kind: "release" })!;
    expect(g.earned(MARK.brightestStar)).toBe(false);
    g.cross(released.run);
    expect(g.run().light).toBe(BRIGHTEST_STAR_LIGHT);
    expect(g.earned(MARK.brightestStar)).toBe(true);
    expect(g.earned(MARK.ascetic)).toBe(true);
  });
});
