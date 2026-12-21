import { expect, it } from "vitest";
import { HOUSE_PREVIEW_SCENES } from "@/data/narrative/house-preview";
import { getScenario } from "@/data/narrative-scenarios";
import { houseSign, runChart } from "@/game/chart";
import { remainingResolve } from "@/game/combust";
import { previewCrossing, RELINQUISH_PRICE } from "@/game/crossing";
import { PLANETS } from "@/game/data";
import { beginNarrativeEncounter } from "@/game/encounter";
import { narrativeContext, previewOption, resolveNarrative, visibleOptions } from "@/game/narrative";
import { getEffectiveStats } from "@/game/relational";
import { beginRun, MAPS_PER_RUN } from "@/game/run";
import { createStubPrince } from "./fixtures";

function visit(house: number) {
  const prince = createStubPrince({ seed: 760 });
  for (const p of PLANETS) prince.chart.planets[p].dignity = "Neutral";
  const scenario = HOUSE_PREVIEW_SCENES[house - 1]!;
  const run = beginRun(42);
  run.encounter = beginNarrativeEncounter({ run, house, scenarioId: scenario.scenarioId });
  return { prince, run, scenario };
}

it("gives every response a line and uses the live scene for Relationships", () => {
  for (let house = 1; house <= 12; house++) {
    const { run, prince, scenario } = visit(house);
    expect(scenario.house).toBe(house);
    expect(scenario.sign).toBe(houseSign(prince.chart, house));
    const ctx = narrativeContext(prince, run, house);
    const ids = (scene: typeof scenario) => visibleOptions(run, ctx, scene).map(({ option }) => option.id);
    expect(ids(scenario)).toEqual([...Object.keys(scenario.lines), "leave"]);
    const live = getScenario(scenario.scenarioId);
    if (house === 7) expect(scenario).toBe(live);
    else expect(ids(live)).not.toContain("first");
  }
});

it("always offers Leave without charging or changing the chart", () => {
  for (let house = 1; house <= 12; house++) {
    const { prince, run, scenario } = visit(house);
    const next = resolveNarrative(run, prince, scenario, "leave", {})!;
    expect(next).toMatchObject({ encounter: { resolved: true }, gains: run.gains, state: run.state, light: run.light });
    expect(next.encounter).not.toMatchObject({ joy: true });
  }
});

it("at Self, any single stat costs 12 Health", () => {
  const { prince, run, scenario } = visit(1);
  for (const [id, stat] of [["first", "resolve"], ["second", "testimony"], ["third", "affliction"]] as const) {
    const next = resolveNarrative(run, prince, scenario, id, { chosen: "Sun" })!;
    expect(next.gains.Sun).toEqual({ ...run.gains.Sun, [stat]: 12, luck: 12 });
    expect(remainingResolve(runChart(prince.chart, next).planets.Sun, next.state.Sun))
      .toBe(getEffectiveStats(prince.chart, "Sun").resolve - 12);
  }
});

it("keeps training available without a bonus when the joy planet is locked or injured", () => {
  const { prince, run, scenario } = visit(1);
  const train = () => resolveNarrative(run, prince, scenario, "second", { chosen: "Moon" });
  const ordinary = { gains: { Moon: { testimony: 12, luck: 0 } }, encounter: { joy: false } };
  prince.numRelationalEncounters = 0;
  expect(train()).toMatchObject(ordinary);
  prince.numRelationalEncounters = 1;
  run.state.Mercury.tension = 12;
  expect(train()).toMatchObject(ordinary);
});

it("at Livelihood, domicile waives the Moon's Health cost and leaves the 36 Light price intact", () => {
  const { prince, run, scenario } = visit(2);
  Object.assign(prince.chart.planets.Moon, { sign: scenario.sign, dignity: "Domicile" });
  const buy = (id: string) => resolveNarrative(run, prince, scenario, id, { chosen: "Moon" });
  run.light = 24;
  const small = buy("first")!;
  expect(small.gains.Moon.resolve).toBe(12);
  expect(small.light).toBe(24);
  expect(buy("second")).toBeNull();
  run.light = 36;
  const large = buy("second")!;
  expect(large.light).toBe(0);
  expect(large.gains.Moon.resolve).toBe(24);
  expect(large.map.outcomes[run.map.currentNodeId]!.lightDelta).toBe(-36);
  for (const next of [small, large]) {
    expect(remainingResolve(runChart(prince.chart, next).planets.Moon, next.state.Moon))
      .toBe(getEffectiveStats(prince.chart, "Moon").resolve);
  }
});

it("adjusts a fixed Health price by the payer's dignity without turning a discount into healing", () => {
  const { prince, run, scenario } = visit(5);
  const saturn = prince.chart.planets.Saturn;
  saturn.sign = scenario.sign;
  const train = () => resolveNarrative(run, prince, scenario, "third", { chosen: "Saturn" })!;
  for (const [dignity, price] of [
    ["Fall", 48], ["Detriment", 36], ["Neutral", 24], ["Domicile", 12], ["Exaltation", 0],
  ] as const) {
    saturn.dignity = dignity;
    expect(train().state.Saturn.tension).toBe(price);
  }
  run.state.Saturn.tension = 12;
  run.encounter!.fortunate = ["Saturn"];
  expect(train().state.Saturn.tension).toBe(12);
});

it("requires Mars in fall to survive the adjusted price even when training max Health", () => {
  const { prince, run, scenario } = visit(2);
  Object.assign(prince.chart.planets.Mars, { sign: scenario.sign, dignity: "Fall" });
  const healthAfterTraining = () => {
    const next = resolveNarrative(run, prince, scenario, "first", { chosen: "Mars" });
    return next && remainingResolve(runChart(prince.chart, next).planets.Mars, next.state.Mars);
  };
  expect(getEffectiveStats(prince.chart, "Mars").resolve).toBe(36);
  expect(healthAfterTraining()).toBeNull();
  run.encounter!.fortunate = ["Mars"];
  expect(healthAfterTraining()).toBe(12);
  run.encounter!.fortunate = [];
  run.gains.Mars.resolve = 12;
  run.state.Mars.tension = 12; // The new capacity starts empty.
  expect(healthAfterTraining()).toBeNull();
  run.state.Mars.tension = 0;
  expect(healthAfterTraining()).toBe(12);
});

it("at Communication, only the teacher pays and the lit student must be weaker in the chosen action", () => {
  const { prince, run, scenario } = visit(3);
  const pair = { chosen: "Moon", partner: "Sun" } as const;
  const teachHealing = () => resolveNarrative(run, prince, scenario, "first", pair);
  const healing = teachHealing()!;
  expect(healing.state.Moon.tension).toBe(12);
  expect(healing.state.Sun.tension).toBe(0);
  expect(healing.gains.Sun).toMatchObject({ testimony: 12, luck: 12 });
  expect(healing.gains.Moon.luck).toBe(0);
  expect(resolveNarrative(run, prince, scenario, "second", pair)).toBeNull();
  const damage = resolveNarrative(run, prince, scenario, "second", { chosen: "Sun", partner: "Moon" })!;
  expect(damage.gains.Moon.affliction).toBe(12);
  run.gains.Sun.testimony = 12; // Now tied with Moon.
  expect(teachHealing()).toBeNull();
  run.gains.Sun.testimony = 0;
  run.state.Sun.tension = getEffectiveStats(prince.chart, "Sun").resolve;
  expect(teachHealing()).toBeNull();
});

it("at Home, pays current Health for empty capacity on one or two planets", () => {
  const { prince, run, scenario } = visit(4);
  const chosen = "Sun", partner = "Moon";
  const alone = resolveNarrative(run, prince, scenario, "first", { chosen })!;
  const together = resolveNarrative(run, prince, scenario, "second", { chosen, partner })!;
  for (const [next, planet, paid] of [[alone, chosen, 24], [together, chosen, 12], [together, partner, 12]] as const) {
    expect(next.gains[planet].resolve).toBe(paid);
    expect(remainingResolve(runChart(prince.chart, next).planets[planet], next.state[planet]))
      .toBe(getEffectiveStats(prince.chart, planet).resolve - paid);
  }
  expect(run.state.Sun.tension).toBe(0);
  run.state.Moon.tension = getEffectiveStats(prince.chart, partner).resolve - 12;
  expect(resolveNarrative(run, prince, scenario, "second", { chosen, partner })).toBeNull();
  expect(resolveNarrative(run, prince, scenario, "first", { chosen, partner })).toBeNull();
  run.gains.Sun.resolve = 132;
  expect(resolveNarrative(run, prince, scenario, "first", { chosen })).toBeNull();
});

it("assigns Healing and Damage in selection order whether the first planet pays or both share", () => {
  const { prince, run, scenario } = visit(7);
  const pair = { chosen: "Sun", partner: "Mars" } as const;
  const ctx = narrativeContext(prince, run, 7);
  const rows = visibleOptions(run, ctx, scenario);
  expect(rows.map(({ option }) => option.id)).toEqual(["first", "second", "leave"]);
  for (const [id, first, second] of [["first", 24, 0], ["second", 12, 12]] as const) {
    const { option, selections } = rows.find(({ option }) => option.id === id)!;
    expect(selections).toContainEqual(pair);
    const next = resolveNarrative(run, prince, scenario, id, pair)!;
    expect([next.gains.Sun.testimony, next.gains.Mars.affliction]).toEqual([12, 12]);
    expect([next.state.Sun.tension, next.state.Mars.tension]).toEqual([first, second]);
    const reversed = resolveNarrative(run, prince, scenario, id, { chosen: "Mars", partner: "Sun" })!;
    expect(reversed.gains.Mars).toEqual(next.gains.Sun);
    expect(reversed.gains.Sun).toEqual(next.gains.Mars);
    expect([reversed.state.Mars.tension, reversed.state.Sun.tension]).toEqual([first, second]);
    expect(previewOption(run, ctx, option, pair)).toMatchObject({
      ok: true, success: { gains: next.gains, state: next.state, light: next.light },
    });
  }
  expect(resolveNarrative(run, prince, scenario, "first", { chosen: "Sun" })).toBeNull();
  expect(resolveNarrative(run, prince, scenario, "first", { chosen: "Sun", partner: "Sun" })).toBeNull();
  run.gains.Mars.affliction = 24;
  expect(resolveNarrative(run, prince, scenario, "first", pair)).toBeNull();
});

it("lets a dark planet gain Damage only as the second planet when the first pays in full", () => {
  const { prince, run, scenario } = visit(7);
  run.state.Mars.tension = getEffectiveStats(prince.chart, "Mars").resolve;
  const pair = { chosen: "Moon", partner: "Mars" } as const;
  const next = resolveNarrative(run, prince, scenario, "first", pair)!;
  expect(next.gains.Mars.affliction).toBe(12);
  expect(next.state.Mars).toEqual(run.state.Mars);
  expect(resolveNarrative(run, prince, scenario, "first", { chosen: "Mars", partner: "Moon" })).toBeNull();
  expect(resolveNarrative(run, prince, scenario, "second", pair)).toBeNull();
  prince.numRelationalEncounters = 0;
  expect(resolveNarrative(run, prince, scenario, "first", pair)).toBeNull();
});

it("uses each payer's Fortune for eligibility, preview and payment at Relationships", () => {
  const { prince, run, scenario } = visit(7);
  run.encounter!.fortunate = ["Moon"];
  const pair = { chosen: "Sun", partner: "Moon" } as const;
  run.state.Moon.tension = getEffectiveStats(prince.chart, "Moon").resolve - 12;
  const ctx = narrativeContext(prince, run, 7);
  const shared = visibleOptions(run, ctx, scenario)[1]!;
  expect(shared.selections).toContainEqual(pair);
  const next = resolveNarrative(run, prince, scenario, "second", pair)!;
  expect(next.state.Sun.tension).toBe(12);
  expect(next.state.Moon.tension).toBe(run.state.Moon.tension);
  expect(previewOption(run, ctx, shared.option, pair)).toMatchObject({ ok: true, success: { state: next.state } });
  const alone = resolveNarrative(run, prince, scenario, "first", pair)!;
  expect(alone.state.Sun.tension).toBe(24);
  expect(alone.state.Moon).toEqual(run.state.Moon);
});

it("prices each payer independently and ignores dignity outside the house and on unpaid roles", () => {
  const { prince, run, scenario } = visit(7);
  Object.assign(prince.chart.planets.Jupiter, { sign: scenario.sign, dignity: "Domicile" });
  Object.assign(prince.chart.planets.Mercury, { sign: scenario.sign, dignity: "Detriment" });
  Object.assign(prince.chart.planets.Sun, { sign: "Leo", dignity: "Domicile" });
  const pair = { chosen: "Jupiter", partner: "Mercury" } as const;
  const share = resolveNarrative(run, prince, scenario, "second", pair)!;
  expect(share.state).toMatchObject({ Jupiter: { tension: 0 }, Mercury: { tension: 24 } });
  const alone = resolveNarrative(run, prince, scenario, "first", { ...pair, chosen: "Sun" })!;
  expect(alone.state).toMatchObject({ Sun: { tension: 24 }, Mercury: { tension: 0 } });
});

it("requires Damage from the recipient or a dark donor at Transformation, leaving at least 12", () => {
  const { prince, run, scenario } = visit(8);
  const chosen = "Sun", partner = "Moon";
  const own = resolveNarrative(run, prince, scenario, "first", { chosen })!;
  expect(own.gains.Sun).toMatchObject({ resolve: 24, affliction: -12 });
  const inherit = () => resolveNarrative(run, prince, scenario, "second", { chosen, partner });
  expect(inherit()).toBeNull();
  const moon = getEffectiveStats(prince.chart, partner);
  run.state.Moon.tension = moon.resolve;
  run.gains.Moon.affliction = 24 - moon.affliction;
  const next = inherit()!;
  expect(getEffectiveStats(runChart(prince.chart, next), partner).affliction).toBe(12);
  expect(next.gains.Sun).toMatchObject({ resolve: 24, affliction: 0 });
  expect(next.state.Sun.tension).toBe(36);
  run.gains.Moon.affliction -= 12;
  expect(inherit()).toBeNull();
});

it("at Creativity, both gains must fit and the trainee receives one joy bonus", () => {
  const { prince, run, scenario } = visit(5);
  const selected = { chosen: "Venus" } as const;
  run.gains.Venus.luck = 12;
  const ctx = narrativeContext(prince, run, 5);
  const option = visibleOptions(run, ctx, scenario)[2]!.option;
  const preview = previewOption(run, ctx, option, selected);
  const take = () => resolveNarrative(run, prince, scenario, option.id, selected);
  const next = take()!;
  expect(next.gains.Venus).toMatchObject({ testimony: 12, affliction: 12, luck: 24 });
  expect(next.state.Venus.tension).toBe(24);
  expect(next.encounter).toMatchObject({ joy: true });
  expect(preview).toMatchObject({ ok: true, success: { gains: next.gains, state: next.state } });
  expect(run.gains.Venus.luck).toBe(12);
  run.gains.Venus.testimony = 24;
  expect(take()).toBeNull();
});

it("at Labor, longer work on one planet adds Damage, then capacity, then more Damage", () => {
  const { prince, run, scenario } = visit(6);
  const work = (id: string) => resolveNarrative(run, prince, scenario, id, { chosen: "Sun" });
  for (const [id, cost, affliction, resolve] of [["first", 12, 12, 0], ["second", 24, 12, 12], ["third", 36, 24, 12]] as const) {
    const next = work(id)!;
    expect(next.gains.Sun).toMatchObject({ affliction, resolve });
    expect(remainingResolve(runChart(prince.chart, next).planets.Sun, next.state.Sun))
      .toBe(getEffectiveStats(prince.chart, "Sun").resolve - cost);
  }
  run.state.Sun.tension = getEffectiveStats(prince.chart, "Sun").resolve - 36;
  expect(work("third")).toBeNull();
});

it("at Pilgrimage, trains the lowest effective stat, breaking ties by max Health, Healing, then Damage", () => {
  const { prince, run, scenario } = visit(9);
  const train = (id: string) => resolveNarrative(run, prince, scenario, id, { chosen: "Mercury" })!;
  prince.chart.planets.Mercury.base.resolve = 36; // Tie all three effective stats.
  const first = train("first");
  expect(first.gains.Mercury.resolve).toBe(12);
  run.gains.Mercury.resolve = 12;
  run.state.Mercury.tension = 12;
  const second = train("second");
  expect(second.gains.Mercury.testimony).toBe(24);
  expect(second.state.Mercury.tension).toBe(36);
  run.gains.Mercury.testimony = 12;
  expect(train("first").gains.Mercury.affliction).toBe(12);
});

it("at Achievement, accepts ties for first and counts all unlocked planets, even dark ones", () => {
  const { prince, run, scenario } = visit(10);
  const train = () => resolveNarrative(run, prince, scenario, "third", { chosen: "Sun" });
  run.state.Mars.tension = getEffectiveStats(prince.chart, "Mars").resolve;
  expect(train()).toBeNull();
  run.gains.Sun.affliction = 12; // Sun now matches Mars.
  expect(train()!.gains.Sun.affliction).toBe(24);
  run.gains.Sun.affliction = 0;
  prince.numRelationalEncounters = 4;
  expect(train()!.gains.Sun.affliction).toBe(12);
});

it("at Friendship, offers a free gain to any lit planet tied for least current Health", () => {
  const { prince, run, scenario } = visit(11);
  run.state.Mars.tension = getEffectiveStats(prince.chart, "Mars").resolve;
  for (const p of ["Moon", "Sun"] as const) run.state[p].tension = getEffectiveStats(prince.chart, p).resolve - 12;
  const rows = visibleOptions(run, narrativeContext(prince, run, 11), scenario);
  expect(rows[0]!.selections).toEqual([{ chosen: "Moon" }, { chosen: "Sun" }]);
  const next = resolveNarrative(run, prince, scenario, "first", { chosen: "Sun" })!;
  expect(next.gains.Sun.resolve).toBe(12);
  expect(remainingResolve(runChart(prince.chart, next).planets.Sun, next.state.Sun)).toBe(12);
});

it("at The Hidden, withdrawal spends all current Health unless this is the last lit planet", () => {
  const { prince, run, scenario } = visit(12);
  Object.assign(prince.chart.planets.Moon, { sign: scenario.sign, dignity: "Exaltation" });
  run.encounter!.fortunate = ["Moon"];
  run.state.Moon.tension = 12;
  const withdraw = () => resolveNarrative(run, prince, scenario, "first", { chosen: "Moon" });
  const next = withdraw()!;
  expect(next.gains.Moon.resolve).toBe(24);
  expect(remainingResolve(runChart(prince.chart, next).planets.Moon, next.state.Moon)).toBe(0);
  expect(next.map.outcomes[run.map.currentNodeId]!.combusts).toEqual(["Moon"]);
  prince.numRelationalEncounters = 0;
  expect(withdraw()).toBeNull();
});

it("at The Hidden, investing Light in a dark planet leaves it dark without a new combustion", () => {
  const { prince, run, scenario } = visit(12);
  run.mapsCompleted = MAPS_PER_RUN - 1;
  run.light = 36;
  const invest = () => resolveNarrative(run, prince, scenario, "second", { chosen: "Moon" });
  expect(invest()).toBeNull();
  run.state.Moon.tension = getEffectiveStats(prince.chart, "Moon").resolve;
  const next = invest()!;
  expect(next.light).toBe(0);
  expect(remainingResolve(runChart(prince.chart, next).planets.Moon, next.state.Moon)).toBe(0);
  expect(next.map.outcomes[run.map.currentNodeId]!.combusts).toEqual([]);
  const crossing = { run: { ...next, encounter: null }, relinquished: [] };
  const released = previewCrossing(prince, crossing, { kind: "release" })!;
  expect(next.gains.Moon.luck).toBe(12);
  expect(released.run.light).toBe(3 * RELINQUISH_PRICE);
});
