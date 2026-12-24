import type { PlanetName } from "@/game/types";

export { HOUSE_OFFERS as HOUSE_OPTIONS } from "./house-offers";

export interface HouseDef {
  num: number;
  name: string;
  /** Short complementary gloss for UI (e.g. "illness and service"). */
  gloss: string;
  classicalName: string;
  /** Grants the trained planet Fortune while unlocked and at full Health. */
  joy: PlanetName | null;
  /** Natural-zodiac ruler — visual color anchor (matches map node color). */
  ruler: PlanetName;
  theme: string;
  angular: "ASC" | "IC" | "DSC" | "MC" | null;
}

/**
 * 12 houses per houses.md §1 and §4.
 * Ruler column = natural-zodiac sign rulership per screens.md §4.5.
 */
export const HOUSES: HouseDef[] = [
  { num: 1,  name: "Self",            gloss: "the body and vitality",   classicalName: "Horoskopos",      joy: "Mercury", ruler: "Mars",    theme: "Identity, the body, emergence — the chart's point of view.",                                          angular: "ASC" },
  { num: 2,  name: "Livelihood",      gloss: "money and resources",     classicalName: "Gate of Hades",   joy: null,      ruler: "Venus",   theme: "Resources, scarcity, what one must secure to keep going.",                                            angular: null  },
  { num: 3,  name: "Communication",   gloss: "siblings and short trips", classicalName: "Goddess",         joy: "Moon",    ruler: "Mercury", theme: "Siblings, short journeys, dreams, daily speech — close, intimate.",                                   angular: null  },
  { num: 4,  name: "Home",            gloss: "roots and ancestry",      classicalName: "Hypogeion",       joy: null,      ruler: "Moon",    theme: "Roots, ancestors, endings — the hidden foundation beneath the public self.",                         angular: "IC"  },
  { num: 5,  name: "Creativity",      gloss: "pleasure and play",       classicalName: "Good Fortune",    joy: "Venus",   ruler: "Sun",     theme: "Children, pleasure, play, generative delight.",                                                       angular: null  },
  { num: 6,  name: "Labor",           gloss: "illness and service",     classicalName: "Bad Fortune",     joy: "Mars",    ruler: "Mercury", theme: "Illness, servitude, toil — the body as a site of grinding work, contained when honestly employed.",  angular: null  },
  { num: 7,  name: "Relationships",   gloss: "partners and rivals",     classicalName: "Dysis",           joy: null,      ruler: "Venus",   theme: "Partnership, contracts, open enemies — the threshold of the other.",                                  angular: "DSC" },
  { num: 8,  name: "Transformation",  gloss: "death and inheritance",   classicalName: "Argon",           joy: null,      ruler: "Mars",    theme: "Death, inheritance, others' resources, crisis — the zero-sum house.",                                 angular: null  },
  { num: 9,  name: "Pilgrimage",      gloss: "wisdom and far places",   classicalName: "Theos",           joy: "Sun",     ruler: "Jupiter", theme: "Long journeys, wisdom, foreign lands — illumination at distance.",                                    angular: null  },
  { num: 10, name: "Achievement",     gloss: "career and reputation",   classicalName: "Mesouranema",     joy: null,      ruler: "Saturn",  theme: "Reputation, public life, action visible to the world.",                                               angular: "MC"  },
  { num: 11, name: "Friendship",      gloss: "allies and fortune",      classicalName: "Agathos Daimon",  joy: "Jupiter", ruler: "Saturn",  theme: "Friends, allies, hopes, gifts that arrive from outside.",                                              angular: null  },
  { num: 12, name: "The Hidden",      gloss: "sorrow and the unseen",   classicalName: "Kakos Daimon",    joy: "Saturn",  ruler: "Jupiter", theme: "Sorrows, hidden enemies, exile — slow heavy concealment, contained when honestly employed.",          angular: null  },
];
