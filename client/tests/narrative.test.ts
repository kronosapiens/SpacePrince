import { describe, expect, it } from "vitest";
import { HOUSE_OPTIONS } from "@/data/houses";
import { NARRATIVE_SCENARIOS } from "@/data/narrative-scenarios";
import {
  availableSelections, joyPresent, narrativeContext, previewOption, resolveNarrative,
  visibleOptions, withOccupants, type Occupant,
} from "@/game/narrative";
import { runChart } from "@/game/chart";
import { beginNarrativeEncounter } from "@/game/encounter";
import { isCombusted } from "@/game/combust";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { PLANETS, SIGNS } from "@/game/data";
import { beginRun, isOver } from "@/game/run";
import { describeOptionParts, occupantLine } from "@/copy/narrative";
import type { PlanetName, PlanetStats } from "@/game/types";
import { createStubPrince } from "./fixtures";

/** A house's Libra scene, on a chart whose planets all sit outside Libra. */
function setup(house: number, numRelationalEncounters = 64) {
  const scenario = NARRATIVE_SCENARIOS.find((s) => s.house === house && s.sign === "Libra")!;
  const prince = createStubPrince({ numRelationalEncounters });
  prince.chart.ascendantSign = SIGNS[(SIGNS.indexOf("Libra") - house + 13) % 12]!;
  for (const p of PLANETS) prince.chart.planets[p].sign = "Aries";
  const run = { ...beginRun(42), light: 120 };
  for (const p of PLANETS) run.state[p].tension = 0;
  run.encounter = beginNarrativeEncounter({ run, house, scenarioId: scenario.scenarioId });
  const context = () => narrativeContext(prince, run, house);
  const offered = () => visibleOptions(run, context(), scenario).map(({ option }) => option.id);
  const option = (id: string) => HOUSE_OPTIONS[house - 1]!.find((o) => o.id === id)!;
  const stat = (p: PlanetName, key: keyof PlanetStats) => getEffectiveStatsFromPlacement(runChart(prince.chart, run).planets[p])[key];
  /** Brings a stat's total to `total` through the run's gains. */
  const setStat = (p: PlanetName, key: keyof PlanetStats, total: number) => { run.gains[p][key] += total - stat(p, key); };
  const darken = (p: PlanetName) => { run.state[p].tension = stat(p, "resolve"); };
  return { prince, run, scenario, context, offered, option, stat, setStat, darken };
}

const aside = (id: string, house: number) =>
  describeOptionParts(HOUSE_OPTIONS[house - 1]!.find((o) => o.id === id)!).map((part) => part.text).join("");

describe("house options", () => {
  it("words each option's aside from the house's row", () => {
    expect([aside("revive", 4), aside("restore", 4)]).toEqual([
      "−12 Healing on a chosen planet · call it back at half Health",
      "−12 Healing on a chosen planet · heal it in full",
    ]);
    expect(aside("joy", 1)).toBe("−12 max Health each · call back or heal all");
    expect([aside("restore", 5), aside("joy", 5), aside("leave", 5)]).toEqual([
      "Expend 48 Light · Heal 24 on a chosen planet",
      "Expend 96 Light · Heal 24 on each planet",
      "Leave",
    ]);
    expect([aside("take", 6), aside("joy", 6), aside("spare", 6), aside("take", 8)]).toEqual([
      "Damage 24 on a chosen planet · +12 Damage",
      "Damage 24 on each planet · +12 Damage each",
      "Expend 48 Light",
      "Damage 24 on a chosen planet · +12 Fortune",
    ]);
    expect(aside("restore", 10)).toBe("−12 Fortune on a chosen planet · heal it in full");
    const { context, option } = setup(5);
    expect(describeOptionParts(option("joy"), context()).map((part) => part.text).join(""))
      .toBe("Venus's Joy · Expend 96 Light · Heal 24 on each planet");
  });

  it("gives up the stat before bringing a planet back at half Health in House I", () => {
    const { run, prince, scenario, setStat, darken } = setup(1);
    setStat("Venus", "resolve", 24);
    darken("Venus");
    const next = resolveNarrative(run, prince, scenario, "revive", { chosen: "Venus" })!;
    const venus = runChart(prince.chart, next).planets.Venus;
    expect(getEffectiveStatsFromPlacement(venus).resolve).toBe(12);
    expect(next.state.Venus.tension).toBe(6);
    expect(isCombusted(venus, next.state.Venus)).toBe(false);
  });

  it("restores a lit planet in full, judged before the stat is given up, and refuses one without tension", () => {
    const { run, prince, scenario, context, option, setStat } = setup(1);
    setStat("Moon", "resolve", 36);
    run.state.Moon.tension = 30;
    const next = resolveNarrative(run, prince, scenario, "restore", { chosen: "Moon" })!;
    expect(next.state.Moon.tension).toBe(0);
    expect(next.gains.Moon.resolve).toBe(run.gains.Moon.resolve - 12);
    run.state.Moon.tension = 0;
    expect(previewOption(run, context(), option("restore"), { chosen: "Moon" }).ok).toBe(false);
  });

  it("stops a stat given up at 12", () => {
    const { run, context, option, setStat } = setup(10);
    run.state.Moon.tension = 24;
    run.state.Sun.tension = 24;
    setStat("Moon", "luck", 12);
    expect(previewOption(run, context(), option("restore"), { chosen: "Moon" }).ok).toBe(false);
    expect(availableSelections(run, context(), option("restore"))).toEqual([{ chosen: "Sun" }]);
  });

  it("with Mercury at full Health, House I brings back every planet that needs it, leaving out one at the stop", () => {
    const { run, prince, scenario, offered, setStat, darken, stat } = setup(1);
    const venus = stat("Venus", "resolve");
    darken("Venus");
    run.state.Moon.tension = 12;
    setStat("Saturn", "resolve", 12);
    darken("Saturn");
    expect(offered()).toEqual(["revive", "restore", "joy"]);
    const next = resolveNarrative(run, prince, scenario, "joy", {})!;
    expect(next.state.Venus.tension).toBe((venus - 12) / 2);
    expect(next.state.Moon.tension).toBe(0);
    expect({ Saturn: next.state.Saturn, Mercury: next.state.Mercury }).toEqual({ Saturn: run.state.Saturn, Mercury: run.state.Mercury });
    expect(PLANETS.filter((p) => next.gains[p].resolve !== run.gains[p].resolve)).toEqual(["Moon", "Venus"]);
  });

  it("leaves the joy option out when nothing can be taken and a leave is added", () => {
    const { offered, context } = setup(1);
    expect(joyPresent(context())).toBe(true);
    expect(offered()).toEqual(["revive", "restore", "leave"]);
  });

  it("grows the stat before the tension lands, so a planet near its end combusts and keeps the gain", () => {
    const { run, prince, scenario, stat } = setup(12, 0);
    const composure = stat("Moon", "resolve");
    run.state.Moon.tension = composure - 12;
    run.light = 0;
    const next = resolveNarrative(run, prince, scenario, "take", { chosen: "Moon" })!;
    expect(next.gains.Moon.resolve).toBe(12);
    expect(next.state.Moon.tension).toBe(composure + 12);
    expect(isOver(next, prince.chart, 0)).toBe(true);
  });

  it("spares the tension for the full price and nothing else", () => {
    const { run, prince, scenario, context, option } = setup(2);
    run.light = 36;
    expect(previewOption(run, context(), option("spare")).ok).toBe(false);
    run.light = 48;
    const next = resolveNarrative(run, prince, scenario, "spare", {})!;
    expect({ light: next.light, state: next.state, gains: next.gains }).toEqual({ light: 0, state: run.state, gains: run.gains });
  });

  it("heals from zero for the ordinary Light cost", () => {
    const { run, prince, scenario, darken, stat } = setup(11);
    darken("Mars");
    run.light = 47;
    expect(resolveNarrative(run, prince, scenario, "restore", { chosen: "Mars" })).toBeNull();
    run.light = 48;
    const next = resolveNarrative(run, prince, scenario, "restore", { chosen: "Mars" })!;
    expect(next.state.Mars.tension).toBe(stat("Mars", "resolve") - 24);
    expect(next.light).toBe(0);
  });

  it("heals every injured unlocked planet with the joy, including planets at zero Health", () => {
    const { run, prince, scenario, context, option, darken } = setup(11, 16);
    run.encounter!.fortunate = ["Sun"];
    run.state.Moon.tension = 12;
    run.state.Sun.tension = 36;
    darken("Venus");
    darken("Saturn"); // Still locked.
    expect(availableSelections(run, context(), option("restore"))).toEqual([{ chosen: "Moon" }, { chosen: "Venus" }, { chosen: "Sun" }]);
    const next = resolveNarrative(run, prince, scenario, "joy", {})!;
    expect([next.state.Moon.tension, next.state.Sun.tension, next.state.Venus.tension])
      .toEqual([0, 12, run.state.Venus.tension - 24]);
    expect(next.state.Saturn).toEqual(run.state.Saturn);
    expect(next.light).toBe(24);
    for (const p of ["Moon", "Sun", "Venus"] as const) run.state[p].tension = 0;
    expect(previewOption(run, context(), option("joy")).ok).toBe(false);
  });

  it("shows the joy option once its planet is unlocked, and lets it be taken only at full Health", () => {
    const { run, prince, scenario, offered, darken, context, option } = setup(6, 0);
    const canTake = () => availableSelections(run, context(), option("joy")).length > 0;
    expect(offered()).toEqual(["take", "spare"]);
    prince.numRelationalEncounters = 8;
    prince.chart.planets.Mars.dignity = "Fall";
    expect(offered()).toEqual(["take", "joy", "spare"]);
    expect(canTake()).toBe(true);
    run.state.Mars.tension = 12;
    expect(offered()).toEqual(["take", "joy", "spare"]);
    expect(canTake()).toBe(false);
    expect(resolveNarrative(run, prince, scenario, "joy", {})).toBeNull();
    darken("Mars");
    expect(offered()).toEqual(["take", "joy", "spare"]);
    expect(canTake()).toBe(false);
  });

  it("records the choice once and rejects resolved, missing, mismatched, or unoffered choices", () => {
    const { run, prince, scenario } = setup(5);
    const next = resolveNarrative(run, prince, scenario, "leave", {})!;
    expect(next.encounter?.resolved).toBe(true);
    expect(next.map.outcomes[run.map.currentNodeId]).toMatchObject({ summary: "Creativity · leave", lightDelta: 0 });
    expect(resolveNarrative(next, prince, scenario, "leave", {})).toBeNull();
    expect(resolveNarrative({ ...run, encounter: null }, prince, scenario, "leave", {})).toBeNull();
    expect(resolveNarrative(run, prince, NARRATIVE_SCENARIOS.find((s) => s.house === 5 && s.sign === "Aries")!, "leave", {})).toBeNull();
    expect(resolveNarrative(run, prince, scenario, "take", {})).toBeNull();
    expect(resolveNarrative(run, prince, scenario, "joy", {})).toBeNull(); // nothing to restore
  });
});

describe("planets in the house", () => {
  const mercury: Occupant = { planet: "Mercury", dignity: "Neutral" };
  const saturn: Occupant = { planet: "Saturn", dignity: "Domicile" };
  const moon: Occupant = { planet: "Moon", dignity: "Detriment" };
  const terms = (house: number, occupants: Occupant[]) => HOUSE_OPTIONS[house - 1]!.map((o) => withOccupants(o, occupants));

  it("applies Fortune per planet after occupants lower the joy's Health cost", () => {
    const { run, prince, scenario } = setup(6);
    run.encounter!.fortunate = ["Moon"];
    Object.assign(prince.chart.planets.Saturn, { sign: scenario.sign, dignity: "Domicile" });
    const next = resolveNarrative(run, prince, scenario, "joy", {})!;
    expect(next.state.Moon.tension).toBe(0);
    expect(next.state.Mars.tension).toBe(12);
    expect(next.gains.Moon.affliction).toBe(12);
    expect(next.gains.Mars.affliction).toBe(12);
  });

  it.each([
    { occupants: [], cost: 48, taken: 24 },
    { occupants: [mercury], cost: 48, taken: 24 },
    { occupants: [saturn], cost: 24, taken: 12 },
    { occupants: [moon], cost: 72, taken: 36 },
    { occupants: [saturn, moon], cost: 48, taken: 24 },
  ])("move a Light cost by 24 or tension taken by 12, never a stat given up: $occupants.length occupant(s)", ({ occupants, cost, taken }) => {
    const [take, spare] = terms(2, occupants);
    expect(take!.effects).toEqual([{ kind: "gain", stat: "testimony", amount: 12 }, { kind: "tension", delta: taken }]);
    expect(spare!.cost).toBe(cost);
    expect(terms(3, occupants)[0]!.cost).toBe(cost);
    expect(terms(4, occupants)).toEqual(HOUSE_OPTIONS[3]);
  });

  it("are named only when they change the terms, and only those whose dignity counts", () => {
    expect(occupantLine([saturn])).toBe("Saturn is in domicile: the terms are better.");
    expect(occupantLine([mercury, moon])).toBe("Moon is in detriment: the terms are worse.");
    expect(occupantLine([saturn, { planet: "Sun", dignity: "Exaltation" }])).toBe("Saturn is in domicile and Sun is in exaltation: the terms are better.");
    expect(occupantLine([moon, saturn])).toBeNull();
    expect(occupantLine([])).toBeNull();
  });
});
