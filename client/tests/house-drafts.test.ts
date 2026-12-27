import { expect, it } from "vitest";
import { HOUSE_DRAFTS } from "@/data/house-drafts";
import { DRAFT_SCENES } from "@/data/house-drafts/scenes";
import { HOUSES } from "@/data/houses";
import { SIGNS } from "@/game/data";

it("covers each of the twelve houses once in its group", () => {
  const numbers = (group: typeof HOUSE_DRAFTS[number]["group"]) =>
    HOUSE_DRAFTS.filter((draft) => draft.group === group).map((draft) => draft.house).sort((a, b) => a - b);
  expect(numbers("angular")).toEqual([1, 4, 7, 10]);
  expect(numbers("favorable")).toEqual([3, 5, 9, 11]);
  expect(numbers("averse")).toEqual([2, 6, 8, 12]);
});

for (const { house, offers, joy } of HOUSE_DRAFTS) {
  it(`house ${house} has a scene for each sign with six responses and its Joy when present`, () => {
    expect(!!joy).toBe(!!HOUSES[house - 1]!.joy);
    const keys = ["A", "B", "C", "D", "E", "F"];
    expect(Object.keys(offers).sort()).toEqual(keys);
    if (joy) keys.push("joy");
    const scenes = DRAFT_SCENES[house - 1]!;
    expect(Object.keys(scenes).sort()).toEqual([...SIGNS].sort());
    for (const sign of SIGNS) {
      const { text, lines } = scenes[sign];
      expect(text.trim(), sign).not.toBe("");
      expect(text.length, sign).toBeLessThanOrEqual(172);
      expect(Object.keys(lines).sort(), sign).toEqual(keys);
      for (const line of Object.values(lines)) expect(line.trim(), sign).not.toBe("");
    }
  });

  it(`house ${house} uses positive 12-point steps and spends Light only to spare exertion or restore Health`, () => {
    const responses = Object.values(offers);
    if (joy) responses.push(joy);
    for (const { lightCost, planets } of responses) {
      for (const amount of [lightCost, ...planets.flatMap((effect) => Object.values(effect))]) {
        if (typeof amount !== "number") continue;
        expect(amount).toBeGreaterThan(0);
        expect(amount % 12).toBe(0);
      }
      if (lightCost === undefined) continue;
      for (const effect of planets) {
        expect(effect.restore).toBeGreaterThan(0);
        for (const stat of ["constitution", "earnedConstitutionCost", "damage", "damageCost", "healing", "fortune"]) {
          expect(effect).not.toHaveProperty(stat);
        }
      }
    }
  });
}

const restore = (target: string, amount: number) => ({ target, restore: amount });
it.each([
  { house: 3, recovery: [
    [restore("unlocked", 24)], [restore("lit", 12), restore("unlocked", 12)], [restore("dark", 12), restore("dark", 12)],
  ] },
  { house: 9, recovery: [
    [restore("unlocked", 12), restore("unlocked", 12)], [restore("lit", 24)], [restore("dark", 24)],
  ] },
  { house: 11, recovery: [[restore("unlocked", 12)], [restore("leastHealth", 24)], [restore("dark", 24)]] },
])("house $house distributes recovery across the intended recipients", ({ house, recovery }) => {
  const { A, B, C } = HOUSE_DRAFTS.find((draft) => draft.house === house)!.offers;
  expect([A.planets, B.planets, C.planets]).toEqual(recovery);
});

it("Home offers a choice between providing for one planet or two", () => {
  const { offers } = HOUSE_DRAFTS.find((draft) => draft.house === 4)!;
  for (const offer of [offers.A, offers.B, offers.C]) expect(offer.planets).toHaveLength(1);
  for (const offer of [offers.D, offers.E, offers.F]) expect(offer.planets).toHaveLength(2);
});

it("Self offers each stat for free or twice as much for 12 Health", () => {
  const { offers } = HOUSE_DRAFTS.find((draft) => draft.house === 1)!;
  for (const stat of ["constitution", "damage", "healing"]) {
    expect(Object.values(offers)).toContainEqual({ planets: [{ target: "lit", [stat]: 12 }] });
    expect(Object.values(offers)).toContainEqual({ planets: [{ target: "lit", healthCost: 12, [stat]: 24 }] });
  }
});

it.each([
  { house: 3, recipient: "student" },
  { house: 9, recipient: "lowestStat" },
])("house $house offers one lesson per stat to a single $recipient target", ({ house, recipient }) => {
  const { offers } = HOUSE_DRAFTS.find((draft) => draft.house === house)!;
  const stats = [offers.D, offers.E, offers.F].map(({ planets }) => {
    expect(planets).toHaveLength(1);
    const { target, ...lesson } = planets[0]!;
    expect(target).toBe(recipient);
    expect(Object.keys(lesson)).toHaveLength(1);
    return Object.keys(lesson)[0];
  });
  expect(stats.sort()).toEqual(["constitution", "damage", "healing"]);
});

it("every pair of distinct ordinary responses includes a choice that costs no Light", () => {
  for (const { house, offers } of HOUSE_DRAFTS) {
    const paid = Object.values(offers).filter((offer) => offer.lightCost);
    expect(paid.length, `house ${house}`).toBeLessThanOrEqual(1);
  }
});

it("The Hidden can train a dark planet in Healing or restore its Health through withdrawal or Light", () => {
  const { offers } = HOUSE_DRAFTS.find((draft) => draft.house === 12)!;
  expect(offers.C).toEqual({ planets: [{ target: "lit", healthCost: "all" }, { target: "dark", restore: 24 }] });
  expect(offers.D).toEqual({ planets: [{ target: "lit", healthCost: 12 }, { target: "dark", healing: 12 }] });
  expect(offers.F).toEqual({ planets: [{ target: "dark", restore: 24 }], lightCost: 24 });
});

it("Transformation grants the same Constitution for Damage from the recipient or a dark donor", () => {
  const { offers } = HOUSE_DRAFTS.find((draft) => draft.house === 8)!;
  const recipient = { target: "lit", constitution: 24 };
  expect(offers.B.planets).toEqual([{ ...recipient, damageCost: 12 }]);
  expect(offers.C.planets).toEqual([recipient, { target: "dark", damageCost: 12 }]);
});

it("Achievement leaders can train alone or spend Health to share the same gain", () => {
  const { offers } = HOUSE_DRAFTS.find((draft) => draft.house === 10)!;
  for (const stat of ["constitution", "damage", "healing"]) {
    const leader = { target: "leader", [stat]: 12 };
    expect(Object.values(offers)).toContainEqual({ planets: [leader] });
    expect(Object.values(offers)).toContainEqual({
      planets: [{ ...leader, healthCost: 12 }, { target: "unlocked", [stat]: 12 }],
    });
  }
});

it("Creativity offers each pair of recovery, Constitution, Healing and Damage once", () => {
  const { offers } = HOUSE_DRAFTS.find((draft) => draft.house === 5)!;
  const effects = ["restore", "constitution", "healing", "damage"];
  for (const [i, first] of effects.entries()) {
    const target = first === "restore" ? "unlocked" : "lit";
    for (const second of effects.slice(i + 1)) {
      expect(Object.values(offers)).toContainEqual({ planets: [{ target, [first]: 12, [second]: 12 }] });
    }
  }
});

it("each Joy gives its benefit to the intended planets", () => {
  const byPlanet = Object.fromEntries(HOUSE_DRAFTS
    .filter(({ joy }) => joy)
    .map(({ house, joy }) => [HOUSES[house - 1]!.joy, joy]));
  expect(byPlanet).toEqual({
    Mercury: { planets: [{ target: "lit", fortune: 12 }] },
    Moon: { planets: [{ target: "student", healing: 12 }, { target: "teacher", healing: 12 }] },
    Venus: { planets: [{ target: "lit", fortune: 12 }, { target: "lit", fortune: 12 }] },
    Mars: { planets: [{ target: "lit", restore: 12, damage: 12 }] },
    Sun: { planets: [{ target: "lit", constitution: 12, restore: 12 }] },
    Jupiter: { planets: [{ target: "lit", fortune: 24 }] },
    Saturn: { planets: [{ target: "lit", constitution: 12 }] },
  });
});

it("Livelihood can give up earned Constitution to restore Health on the same lit planet", () => {
  const { offers } = HOUSE_DRAFTS.find((draft) => draft.house === 2)!;
  expect(offers.C.planets).toEqual([{ target: "lit", earnedConstitutionCost: 12, restore: 24 }]);
});
