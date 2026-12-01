import type { PlanetName } from "@/game/types";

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

/** The line over the ruler's name: how Light is generated under that ruler
 *  (`RULER_RULES` in `game/score.ts`). `lead` reads in the neutral colour,
 *  with Light in the gold of a named term, and `rule` in the ruler's. */
export const ENCOUNTER_RULES: Record<PlanetName, { lead: string; rule: string }> = {
  Moon:    { lead: "Gain Light through", rule: "your least Composed planet" },
  Mercury: { lead: "Gain Light from",    rule: "contrary effects" },
  Venus:   { lead: "Gain Light from",    rule: "easing the Other" },
  Sun:     { lead: "Gain Light through", rule: "your most Composed planet" },
  Mars:    { lead: "Gain Light from",    rule: "pressing the Other" },
  Jupiter: { lead: "Gain Light from",    rule: "aligned effects" },
  Saturn:  { lead: "Gain Light from",    rule: "planets combusting" },
};
