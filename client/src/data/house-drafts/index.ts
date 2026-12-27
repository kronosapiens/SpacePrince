export type Response = "A" | "B" | "C" | "D" | "E" | "F";

export interface PlanetEffect {
  /** An unlocked recipient may be dark. A student and teacher are distinct
   *  unlocked planets, at least one lit. The teacher has strictly more of
   *  the taught stat and gains it only when listed alongside the student.
   *  Lessons leave Health unchanged.
   *  For lowestStat, the offered stat must be the lit planet’s lowest
   *  among Constitution, Healing and Damage. A leader ranks first among lit
   *  planets in the offered stat. Both comparisons include ties. */
  target: "lit" | "dark" | "leastHealth" | "unlocked" | "student" | "teacher" | "lowestStat" | "leader";
  healthCost?: number | "all";
  /** A sacrifice must leave the donor at least 12 Damage, even when dark. */
  damageCost?: number;
  /** Give up only Constitution gained this run. Reduce capacity first.
   *  The new cap must leave room to restore at least one Health. */
  earnedConstitutionCost?: number;
  /** Health restored up to capacity, including from zero when eligible. */
  restore?: number;
  constitution?: number;
  damage?: number;
  healing?: number;
  fortune?: number;
}

export interface Offer {
  /** One effect per distinct planet. No planets and no cost means leave. */
  planets: [] | [PlanetEffect] | [PlanetEffect, PlanetEffect];
  lightCost?: number;
}

export interface HouseDraft {
  house: number;
  group: "angular" | "favorable" | "averse";
  offers: Record<Response, Offer>;
  /** Extra response when the house's joy planet is unlocked and at full Health. */
  joy?: Offer;
}

/** Proposed choices for #111. Live encounters still use house-offers.ts. */
export const HOUSE_DRAFTS: HouseDraft[] = [
  { // IV · Home
    house: 4,
    group: "angular",
    offers: {
      A: { planets: [{ target: "unlocked", restore: 24 }] },
      B: { planets: [{ target: "lit", healthCost: 24, constitution: 24 }] },
      C: { planets: [{ target: "unlocked", restore: 12, constitution: 12 }] },
      D: { planets: [{ target: "unlocked", restore: 12 }, { target: "unlocked", restore: 12 }] },
      E: { planets: [
        { target: "lit", healthCost: 12, constitution: 12 },
        { target: "lit", healthCost: 12, constitution: 12 },
      ] },
      F: { planets: [{ target: "unlocked", restore: 12 }, { target: "lit", constitution: 12 }] },
    },
  },
  { // VI · Labor
    house: 6,
    group: "averse",
    offers: {
      A: { planets: [{ target: "lit", healthCost: 12 }] },
      B: { planets: [], lightCost: 12 },
      C: { planets: [{ target: "lit", healthCost: 24, constitution: 12 }] },
      D: { planets: [{ target: "lit", healthCost: 12 }, { target: "unlocked", restore: 24 }] },
      E: { planets: [{ target: "unlocked", restore: 12 }] },
      F: { planets: [] },
    },
    joy: { planets: [{ target: "lit", restore: 12, damage: 12 }] },
  },
  { // XI · Friendship
    house: 11,
    group: "favorable",
    offers: {
      A: { planets: [{ target: "unlocked", restore: 12 }] },
      B: { planets: [{ target: "leastHealth", restore: 24 }] },
      C: { planets: [{ target: "dark", restore: 24 }] },
      D: { planets: [{ target: "lit", constitution: 12 }] },
      E: { planets: [{ target: "lit", healing: 12 }] },
      F: { planets: [{ target: "lit", damage: 12 }] },
    },
    joy: { planets: [{ target: "lit", fortune: 24 }] },
  },
  { // VII · Relationships
    house: 7,
    group: "angular",
    offers: {
      A: { planets: [{ target: "lit", healthCost: 24, healing: 12 }, { target: "unlocked", damage: 12 }] },
      B: { planets: [{ target: "lit", healthCost: 12 }, { target: "unlocked", restore: 24 }] },
      C: { planets: [{ target: "lit", healing: 12 }] },
      D: { planets: [
        { target: "lit", healthCost: 12, healing: 12 },
        { target: "lit", healthCost: 12, damage: 12 },
      ] },
      E: { planets: [
        { target: "lit", healthCost: 12, damage: 12 },
        { target: "lit", healthCost: 12, damage: 12 },
      ] },
      F: { planets: [{ target: "unlocked", restore: 12 }, { target: "unlocked", restore: 12 }] },
    },
  },
  { // III · Communication
    house: 3,
    group: "favorable",
    offers: {
      A: { planets: [{ target: "unlocked", restore: 24 }] },
      B: { planets: [{ target: "lit", restore: 12 }, { target: "unlocked", restore: 12 }] },
      C: { planets: [{ target: "dark", restore: 12 }, { target: "dark", restore: 12 }] },
      D: { planets: [{ target: "student", constitution: 12 }] },
      E: { planets: [{ target: "student", healing: 12 }] },
      F: { planets: [{ target: "student", damage: 12 }] },
    },
    joy: { planets: [{ target: "student", healing: 12 }, { target: "teacher", healing: 12 }] },
  },
  { // XII · The Hidden
    house: 12,
    group: "averse",
    offers: {
      A: { planets: [{ target: "lit", healthCost: 12 }] },
      B: { planets: [{ target: "lit", healthCost: "all", constitution: 24 }] },
      C: { planets: [{ target: "lit", healthCost: "all" }, { target: "dark", restore: 24 }] },
      D: { planets: [{ target: "lit", healthCost: 12 }, { target: "dark", healing: 12 }] },
      E: { planets: [] },
      F: { planets: [{ target: "dark", restore: 24 }], lightCost: 24 },
    },
    joy: { planets: [{ target: "lit", constitution: 12 }] },
  },
  { // I · Self
    house: 1,
    group: "angular",
    offers: {
      A: { planets: [{ target: "lit", constitution: 12 }] },
      B: { planets: [{ target: "lit", healthCost: 12, damage: 24 }] },
      C: { planets: [{ target: "lit", healthCost: 12, healing: 24 }] },
      D: { planets: [{ target: "lit", healthCost: 12, constitution: 24 }] },
      E: { planets: [{ target: "lit", healing: 12 }] },
      F: { planets: [{ target: "lit", damage: 12 }] },
    },
    joy: { planets: [{ target: "lit", fortune: 12 }] },
  },
  { // IX · Pilgrimage
    house: 9,
    group: "favorable",
    offers: {
      A: { planets: [{ target: "unlocked", restore: 12 }, { target: "unlocked", restore: 12 }] },
      B: { planets: [{ target: "lit", restore: 24 }] },
      C: { planets: [{ target: "dark", restore: 24 }] },
      D: { planets: [{ target: "lowestStat", constitution: 12 }] },
      E: { planets: [{ target: "lowestStat", healing: 12 }] },
      F: { planets: [{ target: "lowestStat", damage: 12 }] },
    },
    joy: { planets: [{ target: "lit", constitution: 12, restore: 12 }] },
  },
  { // VIII · Transformation
    house: 8,
    group: "averse",
    offers: {
      A: { planets: [{ target: "lit", healthCost: 12 }] },
      B: { planets: [{ target: "lit", damageCost: 12, constitution: 24 }] },
      C: { planets: [{ target: "lit", constitution: 24 }, { target: "dark", damageCost: 12 }] },
      D: { planets: [], lightCost: 12 },
      E: { planets: [] },
      F: { planets: [{ target: "lit", damage: 12 }] },
    },
  },
  { // X · Achievement
    house: 10,
    group: "angular",
    offers: {
      A: { planets: [
        { target: "leader", healthCost: 12, constitution: 12 },
        { target: "unlocked", constitution: 12 },
      ] },
      B: { planets: [{ target: "leader", damage: 12 }] },
      C: { planets: [{ target: "leader", healing: 12 }] },
      D: { planets: [{ target: "leader", constitution: 12 }] },
      E: { planets: [{ target: "leader", healthCost: 12, healing: 12 }, { target: "unlocked", healing: 12 }] },
      F: { planets: [{ target: "leader", healthCost: 12, damage: 12 }, { target: "unlocked", damage: 12 }] },
    },
  },
  { // V · Creativity
    house: 5,
    group: "favorable",
    offers: {
      A: { planets: [{ target: "unlocked", restore: 12, constitution: 12 }] },
      B: { planets: [{ target: "unlocked", restore: 12, healing: 12 }] },
      C: { planets: [{ target: "unlocked", restore: 12, damage: 12 }] },
      D: { planets: [{ target: "lit", constitution: 12, healing: 12 }] },
      E: { planets: [{ target: "lit", constitution: 12, damage: 12 }] },
      F: { planets: [{ target: "lit", healing: 12, damage: 12 }] },
    },
    joy: { planets: [{ target: "lit", fortune: 12 }, { target: "lit", fortune: 12 }] },
  },
  { // II · Livelihood
    house: 2,
    group: "averse",
    offers: {
      A: { planets: [{ target: "lit", healthCost: 12 }] },
      B: { planets: [{ target: "lit", healthCost: 12, constitution: 24 }] },
      C: { planets: [{ target: "lit", earnedConstitutionCost: 12, restore: 24 }] },
      D: { planets: [], lightCost: 12 },
      E: { planets: [] },
      F: { planets: [{ target: "lit", constitution: 12 }] },
    },
  },
];
