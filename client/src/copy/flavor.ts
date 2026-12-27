import type { PlanetName } from "@/game/types";

/** Opening primer (screens.md §9.6). One paragraph per string. TermText
 *  accents named terms and treats `**…**` as emphasis. See docs/writing/primer.md
 *  for the voice. The primer introduces Light and leaves the stats for play. */
export const PRIMER_FRAMING: string[] = [
  "Astrology is one of humanity's oldest systems of knowledge. For millennia, people have made meaning through the stars.",
  "**Space Prince** is a game about yourself, your relationships, and the inner architecture that sustains you.",
  "**Your chart of seven planets is the vehicle for a cosmic journey.**",
  "Along the way, you will encounter wondrous others and navigate strange circumstances.",
  "The goal of the game is to gather Light. At journey's end, your Light becomes a permanent star in the sky.",
];

export const PLANET_INTRO_HEADING = "A planet comes into view";

/** Epithets on the planet introduction and study cards. */
export const PLANET_ROLE: Record<PlanetName, string> = {
  Sun:     "the sovereign",
  Moon:    "the healer",
  Mercury: "the shifter",
  Venus:   "the lover",
  Mars:    "the warrior",
  Jupiter: "the patron",
  Saturn:  "the boundary",
};

/** What each ruling planet is, one line per ruler, written so that the
 *  ruler's rule reads as following from the planet. It does not repeat the
 *  ruler's name. The encounter screen does not show it at present. */
export const ENCOUNTER_OPENINGS: Record<PlanetName, string> = {
  Moon: "Inner life, where you are most vulnerable",
  Mercury: "Wit, where each move meets its opposite",
  Venus: "Pleasure, where tension finds ease",
  Sun: "The self, where you are strongest",
  Mars: "Force, where strength is put to the test",
  Jupiter: "Generosity, where each move is met in kind",
  Saturn: "Limit, and what lies past it",
};
