export const RESPONSES = ["A", "B", "C", "D", "E", "F"] as const;
export type Response = typeof RESPONSES[number];

export interface PlanetEffect {
  /** By default any unlocked planet can take the effect.
   *  A teacher must have more of the taught stat than the student.
   *  Leaders, least Health and the lowest of Stamina, Healing and Damage include ties. */
  target?: "leastHealth" | "student" | "teacher" | "lowestStat" | "leader";
  healthCost?: number | "all";
  /** A sacrifice must leave the donor at least 12 Damage. */
  damageCost?: number;
  /** Give up only Stamina gained this run. Reduce capacity first.
   *  The new cap must leave room to restore at least one Health. */
  earnedStaminaCost?: number;
  /** Health restored up to capacity, including from zero. */
  restore?: number;
  stamina?: number;
  damage?: number;
  healing?: number;
  fortune?: number;
}

export interface Offer {
  /** One effect per distinct planet. An empty offer leaves stats and Light unchanged. */
  planets: [] | [PlanetEffect] | [PlanetEffect, PlanetEffect];
  lightCost?: number;
}

export interface HouseOffers {
  house: number;
  group: "angular" | "favorable" | "averse";
  offers: Record<Response, Offer>;
  /** Extra response when the house's joy planet is unlocked and at full Health. */
  joy?: Offer;
}

export const HOUSE_OFFERS: HouseOffers[] = [
  { // I · Self
    house: 1,
    group: "angular",
    offers: {
      A: { planets: [{ stamina: 12 }] },
      B: { planets: [{ healthCost: 12, damage: 24 }] },
      C: { planets: [{ healthCost: 12, healing: 24 }] },
      D: { planets: [{ healthCost: 12, stamina: 24 }] },
      E: { planets: [{ healing: 12 }] },
      F: { planets: [{ damage: 12 }] },
    },
    joy: { planets: [{ fortune: 12 }] },
  },
  { // II · Livelihood
    house: 2,
    group: "averse",
    offers: {
      A: { planets: [{ healthCost: 12 }] },
      B: { planets: [{ healthCost: 12, stamina: 24 }] },
      C: { planets: [{ earnedStaminaCost: 12, restore: 24 }] },
      D: { planets: [], lightCost: 12 },
      E: { planets: [] },
      F: { planets: [{ stamina: 12 }] },
    },
  },
  { // III · Communication
    house: 3,
    group: "favorable",
    offers: {
      A: { planets: [{ restore: 24 }] },
      B: { planets: [{ restore: 12 }, { healing: 12 }] },
      C: { planets: [{ restore: 12 }, { restore: 12 }] },
      D: { planets: [{ target: "student", stamina: 12 }] },
      E: { planets: [{ target: "student", healing: 12 }] },
      F: { planets: [{ target: "student", damage: 12 }] },
    },
    joy: { planets: [{ target: "student", healing: 12 }, { target: "teacher", healing: 12 }] },
  },
  { // IV · Home
    house: 4,
    group: "angular",
    offers: {
      A: { planets: [{ restore: 24 }] },
      B: { planets: [{ healthCost: 24, stamina: 24 }] },
      C: { planets: [{ restore: 12, stamina: 12 }] },
      D: { planets: [{ restore: 12 }, { restore: 12 }] },
      E: { planets: [{ healthCost: 12, stamina: 12 }, { healthCost: 12, stamina: 12 }] },
      F: { planets: [{ restore: 12 }, { stamina: 12 }] },
    },
  },
  { // V · Creativity
    house: 5,
    group: "favorable",
    offers: {
      A: { planets: [{ restore: 12, stamina: 12 }] },
      B: { planets: [{ restore: 12, healing: 12 }] },
      C: { planets: [{ restore: 12, damage: 12 }] },
      D: { planets: [{ stamina: 12, healing: 12 }] },
      E: { planets: [{ stamina: 12, damage: 12 }] },
      F: { planets: [{ healing: 12, damage: 12 }] },
    },
    joy: { planets: [{ fortune: 12 }, { fortune: 12 }] },
  },
  { // VI · Labor
    house: 6,
    group: "averse",
    offers: {
      A: { planets: [{ healthCost: 12 }] },
      B: { planets: [], lightCost: 12 },
      C: { planets: [{ healthCost: 24, stamina: 12 }] },
      D: { planets: [{ healthCost: 12 }, { restore: 24 }] },
      E: { planets: [{ restore: 12 }] },
      F: { planets: [] },
    },
    joy: { planets: [{ restore: 12, damage: 12 }] },
  },
  { // VII · Relationships
    house: 7,
    group: "angular",
    offers: {
      A: { planets: [{ healthCost: 24, healing: 12 }, { damage: 12 }] },
      B: { planets: [{ healthCost: 12 }, { restore: 24 }] },
      C: { planets: [{ healing: 12 }] },
      D: { planets: [{ healthCost: 12, healing: 12 }, { healthCost: 12, damage: 12 }] },
      E: { planets: [{ healthCost: 12, damage: 12 }, { healthCost: 12, damage: 12 }] },
      F: { planets: [{ restore: 12 }, { restore: 12 }] },
    },
  },
  { // VIII · Transformation
    house: 8,
    group: "averse",
    offers: {
      A: { planets: [{ healthCost: 12 }] },
      B: { planets: [{ damageCost: 12, stamina: 24 }] },
      C: { planets: [{ stamina: 24 }, { damageCost: 12 }] },
      D: { planets: [], lightCost: 12 },
      E: { planets: [] },
      F: { planets: [{ damage: 12 }] },
    },
  },
  { // IX · Pilgrimage
    house: 9,
    group: "favorable",
    offers: {
      A: { planets: [{ restore: 12 }, { restore: 12 }] },
      B: { planets: [{ restore: 12 }] },
      C: { planets: [{ target: "leastHealth", restore: 24 }] },
      D: { planets: [{ target: "lowestStat", stamina: 12 }] },
      E: { planets: [{ target: "lowestStat", healing: 12 }] },
      F: { planets: [{ target: "lowestStat", damage: 12 }] },
    },
    joy: { planets: [{ stamina: 12, restore: 12 }] },
  },
  { // X · Achievement
    house: 10,
    group: "angular",
    offers: {
      A: { planets: [{ target: "leader", healthCost: 12, stamina: 12 }, { stamina: 12 }] },
      B: { planets: [{ target: "leader", damage: 12 }] },
      C: { planets: [{ target: "leader", healing: 12 }] },
      D: { planets: [{ target: "leader", stamina: 12 }] },
      E: { planets: [{ target: "leader", healthCost: 12, healing: 12 }, { healing: 12 }] },
      F: { planets: [{ target: "leader", healthCost: 12, damage: 12 }, { damage: 12 }] },
    },
  },
  { // XI · Friendship
    house: 11,
    group: "favorable",
    offers: {
      A: { planets: [{ restore: 12 }] },
      B: { planets: [{ target: "leastHealth", restore: 24 }] },
      C: { planets: [{ restore: 12 }, { restore: 12 }] },
      D: { planets: [{ stamina: 12 }] },
      E: { planets: [{ healing: 12 }] },
      F: { planets: [{ damage: 12 }] },
    },
    joy: { planets: [{ fortune: 24 }] },
  },
  { // XII · The Hidden
    house: 12,
    group: "averse",
    offers: {
      A: { planets: [{ healthCost: 12 }] },
      B: { planets: [{ healthCost: "all", stamina: 24 }] },
      C: { planets: [{ healthCost: "all" }, { restore: 24 }] },
      D: { planets: [{ healthCost: 12 }, { healing: 12 }] },
      E: { planets: [] },
      F: { planets: [{ restore: 24 }], lightCost: 24 },
    },
    joy: { planets: [{ stamina: 12 }] },
  },
];
