import type { Option, Outcome } from "@/game/narrative";
import type { PlanetName, PlanetStats } from "@/game/types";

/** Where a house stands decides its exchange: an angle brings a planet back
 *  for one of its stats, a favorable place restores a planet for Light, an
 *  averse place grows a stat for tension. */
export type HousePlace = "angle" | "favorable" | "averse";

export interface HouseDef {
  num: number;
  name: string;
  /** Short complementary gloss for UI (e.g. "health and service"). */
  gloss: string;
  classicalName: string;
  place: HousePlace;
  /** Joy planet: once unlocked it adds the option that reaches every planet, taken only while it is at full Composure. Null for the 5 houses without joys. */
  joy: PlanetName | null;
  /** Natural-zodiac ruler — visual color anchor (matches map node color). */
  ruler: PlanetName;
  theme: string;
  angular: "ASC" | "IC" | "DSC" | "MC" | null;
}

/**
 * 12 houses per HOUSES.md §1 and §4.
 * Ruler column = natural-zodiac sign rulership per SCREENS.md §4.5.
 */
export const HOUSES: HouseDef[] = [
  { num: 1,  name: "Self",            gloss: "the body and vitality",   classicalName: "Horoskopos",      place: "angle",     joy: "Mercury", ruler: "Mars",    theme: "Identity, the body, emergence — the chart's point of view.",                                          angular: "ASC" },
  { num: 2,  name: "Livelihood",      gloss: "money and resources",     classicalName: "Gate of Hades",   place: "averse",    joy: null,      ruler: "Venus",   theme: "Resources, scarcity, what one must secure to keep going.",                                            angular: null  },
  { num: 3,  name: "Communication",   gloss: "siblings and short trips", classicalName: "Goddess",         place: "favorable", joy: "Moon",    ruler: "Mercury", theme: "Siblings, short journeys, dreams, daily speech — close, intimate.",                                   angular: null  },
  { num: 4,  name: "Home",            gloss: "roots and ancestry",      classicalName: "Hypogeion",       place: "angle",     joy: null,      ruler: "Moon",    theme: "Roots, ancestors, endings — the hidden foundation beneath the public self.",                         angular: "IC"  },
  { num: 5,  name: "Creativity",      gloss: "pleasure and play",       classicalName: "Good Fortune",    place: "favorable", joy: "Venus",   ruler: "Sun",     theme: "Children, pleasure, play, generative delight.",                                                       angular: null  },
  { num: 6,  name: "Labor",           gloss: "health and service",      classicalName: "Bad Fortune",     place: "averse",    joy: "Mars",    ruler: "Mercury", theme: "Illness, servitude, toil — the body as a site of grinding work, contained when honestly employed.",  angular: null  },
  { num: 7,  name: "Relationships",   gloss: "partners and rivals",     classicalName: "Dysis",           place: "angle",     joy: null,      ruler: "Venus",   theme: "Partnership, contracts, open enemies — the threshold of the other.",                                  angular: "DSC" },
  { num: 8,  name: "Transformation",  gloss: "death and inheritance",   classicalName: "Argon",           place: "averse",    joy: null,      ruler: "Mars",    theme: "Death, inheritance, others' resources, crisis — the zero-sum house.",                                 angular: null  },
  { num: 9,  name: "Pilgrimage",      gloss: "wisdom and far places",   classicalName: "Theos",           place: "favorable", joy: "Sun",     ruler: "Jupiter", theme: "Long journeys, wisdom, foreign lands — illumination at distance.",                                    angular: null  },
  { num: 10, name: "Achievement",     gloss: "career and reputation",   classicalName: "Mesouranema",     place: "angle",     joy: null,      ruler: "Saturn",  theme: "Reputation, public life, action visible to the world.",                                               angular: "MC"  },
  { num: 11, name: "Friendship",      gloss: "allies and fortune",      classicalName: "Agathos Daimon",  place: "favorable", joy: "Jupiter", ruler: "Saturn",  theme: "Friends, allies, hopes, gifts that arrive from outside.",                                              angular: null  },
  { num: 12, name: "The Hidden",      gloss: "sorrow and the unseen",   classicalName: "Kakos Daimon",    place: "averse",    joy: "Saturn",  ruler: "Jupiter", theme: "Sorrows, hidden enemies, exile — slow heavy concealment, contained when honestly employed.",          angular: null  },
];

type Stat = keyof PlanetStats;
const tension = (delta: number): Outcome => ({ kind: "tension", delta });
const gain = (stat: Stat, amount: number): Outcome => ({ kind: "gain", stat, amount });

// Angle: the planet gives up the stat first, then comes back.
const revive = (stat: Stat, amount: number): Option =>
  ({ id: "revive", target: "chosen", effects: [gain(stat, -amount), { kind: "uncombust" }] });
const restoreInFull = (stat: Stat, amount: number): Option =>
  ({ id: "restore", target: "chosen", effects: [gain(stat, -amount), { kind: "restore" }] });
// Favorable: Light expended to restore.
const restore = (amount: number, cost: number): Option =>
  ({ id: "restore", target: "chosen", cost, effects: [tension(-amount)] });
const restoreEach = (amount: number, cost: number): Option =>
  ({ id: "joy", joy: true, target: "each", cost, effects: [tension(-amount)] });
/** Changes nothing: a favorable house's own leave, and the leave any house adds when nothing else can be taken. */
export const LEAVE: Option = { id: "leave", effects: [] };
// Averse: the stat is gained before the tension lands.
const take = (stat: Stat, amount: number, taken: number): Option =>
  ({ id: "take", target: "chosen", effects: [gain(stat, amount), tension(taken)] });
const takeEach = (stat: Stat, amount: number, taken: number): Option =>
  ({ id: "joy", joy: true, target: "each", effects: [gain(stat, amount), tension(taken)] });
const spare = (cost: number): Option => ({ id: "spare", cost, effects: [] });

/** Each house's options in display order, by house number less one, in raw
 *  stat units (one step is 12; Fortune shows 12 as 6). Every scene in a house
 *  offers its row; the scene supplies only the words. */
export const HOUSE_OPTIONS: Option[][] = [
  /* I    */ [revive("resolve", 12), restoreInFull("resolve", 12),
    { id: "joy", joy: true, target: "each", effects: [gain("resolve", -12), { kind: "return" }] }],
  /* II   */ [take("testimony", 12, 24), spare(48)],
  /* III  */ [restore(24, 48), restoreEach(24, 96), LEAVE],
  /* IV   */ [revive("testimony", 12), restoreInFull("testimony", 12)],
  /* V    */ [restore(24, 48), restoreEach(24, 96), LEAVE],
  /* VI   */ [take("affliction", 12, 24), takeEach("affliction", 12, 24), spare(48)],
  /* VII  */ [revive("affliction", 12), restoreInFull("affliction", 12)],
  /* VIII */ [take("luck", 12, 24), spare(48)],
  /* IX   */ [restore(24, 48), restoreEach(24, 96), LEAVE],
  /* X    */ [revive("luck", 12), restoreInFull("luck", 12)],
  /* XI   */ [restore(24, 48), restoreEach(24, 96), LEAVE],
  /* XII  */ [take("resolve", 12, 24), takeEach("resolve", 12, 24), spare(48)],
];
