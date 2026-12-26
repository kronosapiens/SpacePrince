import { expect, it } from "vitest";
import { HOUSE_DRAFTS } from "@/data/house-drafts";
import { HOUSES } from "@/data/houses";

it("covers each of the twelve houses once in its group", () => {
  const numbers = (group: typeof HOUSE_DRAFTS[number]["group"]) =>
    HOUSE_DRAFTS.filter((draft) => draft.group === group).map((draft) => draft.house).sort((a, b) => a - b);
  expect(numbers("angular")).toEqual([1, 4, 7, 10]);
  expect(numbers("favorable")).toEqual([3, 5, 9, 11]);
  expect(numbers("averse")).toEqual([2, 6, 8, 12]);
});

for (const { house, sets, offers, pairs, joy, example } of HOUSE_DRAFTS) {
  it(`house ${house} can draw all six responses in pairs across the two sets`, () => {
    expect(sets.flat().sort()).toEqual(Object.keys(offers).sort());
    for (const choices of Object.values(pairs)) {
      expect(choices.length).toBeGreaterThan(0);
      expect(new Set(choices).size).toBe(choices.length);
      for (const [first, second] of choices) {
        expect(sets[0]).toContain(first);
        expect(sets[1]).toContain(second);
      }
    }
    expect(new Set(Object.values(pairs).flat().join(""))).toEqual(new Set(sets.flat()));
  });

  it(`house ${house} has a line per offer, including its Joy when present`, () => {
    expect(!!joy).toBe(!!HOUSES[house - 1]!.joy);
    const keys = Object.keys(offers);
    if (joy) keys.push("joy");
    expect(Object.keys(example.lines).sort()).toEqual(keys.sort());
    expect(example.text.length).toBeLessThanOrEqual(172);
    for (const line of Object.values(example.lines)) expect(line.trim()).not.toBe("");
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
        expect(effect.target === "dark" ? effect.revive : effect.restore).toBeGreaterThan(0);
        for (const stat of ["constitution", "earnedConstitutionCost", "damage", "damageCost", "healing", "fortune"]) {
          expect(effect).not.toHaveProperty(stat);
        }
      }
    }
  });
}

it("Home offers a choice between providing for one planet or two", () => {
  const { offers, sets } = HOUSE_DRAFTS.find((draft) => draft.house === 4)!;
  for (const id of sets[0]) expect(offers[id].planets).toHaveLength(1);
  for (const id of sets[1]) expect(offers[id].planets).toHaveLength(2);
});

it("Self offers each stat for free or twice as much for 12 Health", () => {
  const { offers } = HOUSE_DRAFTS.find((draft) => draft.house === 1)!;
  for (const stat of ["constitution", "damage", "healing"]) {
    expect(Object.values(offers)).toContainEqual({ planets: [{ target: "lit", [stat]: 12 }] });
    expect(Object.values(offers)).toContainEqual({ planets: [{ target: "lit", healthCost: 12, [stat]: 24 }] });
  }
});

const angular = HOUSE_DRAFTS.filter((draft) => draft.group === "angular");
it.each(angular)("house $house grades each pair by how many responses cost Health", ({ offers, pairs, sets }) => {
  expect(Object.values(pairs).flat()).toHaveLength(9);
  const costsHealth = (id: keyof typeof offers) =>
    offers[id].planets.some((effect) => "healthCost" in effect && !!effect.healthCost);
  for (const first of sets[0]) {
    for (const second of sets[1]) {
      const count = [first, second].filter(costsHealth).length;
      const arrival = (["favorable", "ordinary", "unfavorable"] as const)[count]!;
      expect(pairs[arrival]).toContain(`${first}${second}`);
    }
  }
});

it.each([
  { house: 3, recipient: "student" },
  { house: 9, recipient: "lowestStat" },
])("house $house offers one lesson per stat to a single $recipient target", ({ house, recipient }) => {
  const { offers, sets } = HOUSE_DRAFTS.find((draft) => draft.house === house)!;
  const stats = sets[1].map((id) => {
    const { planets } = offers[id];
    expect(planets).toHaveLength(1);
    const { target, ...lesson } = planets[0]!;
    expect(target).toBe(recipient);
    expect(Object.keys(lesson)).toHaveLength(1);
    return Object.keys(lesson)[0];
  });
  expect(stats.sort()).toEqual(["constitution", "damage", "healing"]);
});

it("The Hidden can exchange all of one planet’s Health for another’s return in a single response", () => {
  const { offers } = HOUSE_DRAFTS.find((draft) => draft.house === 12)!;
  expect(offers.C).toEqual({ planets: [{ target: "lit", healthCost: "all" }, { target: "dark", revive: 24 }] });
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

it("Creativity combines two stats per lesson", () => {
  const { offers, sets } = HOUSE_DRAFTS.find((draft) => draft.house === 5)!;
  const lessons = sets[1].map((id) => offers[id].planets);
  expect(lessons).toContainEqual([{ target: "lit", constitution: 12, healing: 12 }]);
  expect(lessons).toContainEqual([{ target: "lit", constitution: 12, damage: 12 }]);
  expect(lessons).toContainEqual([{ target: "lit", healing: 12, damage: 12 }]);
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

it("Livelihood pairs releasing earned Constitution with a free alternative", () => {
  const { offers, pairs } = HOUSE_DRAFTS.find((draft) => draft.house === 2)!;
  expect(offers.C.planets).toEqual([{ target: "lit", earnedConstitutionCost: 12, restore: 24 }]);
  expect(Object.values(pairs).flat().filter((pair) => pair.includes("C"))).toEqual(["CE", "CF"]);
  expect(offers.E).toEqual({ planets: [] });
  expect(offers.F).toEqual({ planets: [{ target: "lit", constitution: 12 }] });
});
