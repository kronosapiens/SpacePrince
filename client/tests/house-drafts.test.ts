import { expect, it } from "vitest";
import { HOUSE_DRAFTS } from "@/data/house-drafts";
import { HOUSES } from "@/data/houses";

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
        for (const stat of ["constitution", "damage", "healing", "fortune"]) {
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

it.each([4, 7])("house %i grades each pair by how many responses cost Health", (house) => {
  const { offers, pairs, sets } = HOUSE_DRAFTS.find((draft) => draft.house === house)!;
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

it("Communication lessons give a single student one stat to learn from a stronger planet", () => {
  const { offers, sets } = HOUSE_DRAFTS.find((draft) => draft.house === 3)!;
  const stats = sets[1].map((id) => {
    const { planets } = offers[id];
    expect(planets).toHaveLength(1);
    const { target, ...lesson } = planets[0]!;
    expect(target).toBe("student");
    expect(Object.keys(lesson)).toHaveLength(1);
    return Object.keys(lesson)[0];
  });
  expect(stats.sort()).toEqual(["constitution", "damage", "healing"]);
});

it("The Hidden can exchange all of one planet’s Health for another’s return in a single response", () => {
  const { offers } = HOUSE_DRAFTS.find((draft) => draft.house === 12)!;
  expect(offers.C).toEqual({ planets: [{ target: "lit", healthCost: "all" }, { target: "dark", revive: 24 }] });
});
