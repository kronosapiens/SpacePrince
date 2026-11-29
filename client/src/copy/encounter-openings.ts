import type { PlanetName } from "@/game/types";

/** What is fixed for a whole chart-to-chart encounter and read under the
 *  wheels, one of each per ruler. The opening says what the ruling planet is,
 *  so that the rule beneath it reads as following from the planet. It sits
 *  directly under the ruler's name and does not repeat it. */
export const ENCOUNTER_OPENINGS: Record<PlanetName, string> = {
  Moon: "Inner life, where you are most vulnerable",
  Mercury: "Wit, where each move meets its opposite",
  Venus: "Pleasure, where tension finds ease",
  Sun: "The self, where you are strongest",
  Mars: "Force, where strength is put to the test",
  Jupiter: "Generosity, where each move is met in kind",
  Saturn: "Limit, and what lies past it",
};

/** The line under the opening: how Light is generated under that ruler
 *  (`RULER_RULES` in `game/score.ts`). `lead` reads in the neutral colour and
 *  `rule` in the ruler's, closed by a full stop. */
export const ENCOUNTER_RULES: Record<PlanetName, { lead: string; rule: string }> = {
  Moon:    { lead: "Gain Light through", rule: "your planet with the least remaining Resolve, doubled" },
  Mercury: { lead: "Gain Light from",    rule: "effects contrary to the Other" },
  Venus:   { lead: "Gain Light from",    rule: "tension eased in the Other" },
  Sun:     { lead: "Gain Light through", rule: "your planet with the most remaining Resolve, doubled" },
  Mars:    { lead: "Gain Light from",    rule: "tension created in the Other" },
  Jupiter: { lead: "Gain Light from",    rule: "effects in accord with the Other" },
  Saturn:  { lead: "Gain Light from",    rule: "planets going dark on the Other" },
};
