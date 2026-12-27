import type { PlanetName } from "@/game/types";

/** Primer copy — the framing shown at mint, the game's opening intent-and-
 *  stakes beat (screens.md §9.6), and the line that opens the cast form after
 *  it. primer.md holds the voice notes and the codex; the words themselves
 *  live here. One string per paragraph, rendered through `TermText`: `**…**`
 *  marks emphasis, and the named terms take their accent on their own.
 *  Register: spare, confident, unhurried — assumes no astrology. It names
 *  Light and none of the actions or stats; Damage, Heal and Health are
 *  taught in play. */

export const PRIMER_FRAMING: string[] = [
  "Astrology is one of humanity's oldest systems of knowledge. For millennia, people have made meaning through the stars.",
  "**Space Prince** is a game about yourself, your relationships, and the inner architecture that sustains you.",
  "**Your chart of seven planets is the vehicle for a cosmic journey.**",
  "Along the way, you will encounter wondrous others and navigate strange circumstances.",
  "The goal of the game is to gather Light. At journey's end, your Light becomes a permanent star in the sky.",
];

/** The instruction above the cast form. */
export const PRIMER_CAST = "Cast your chart to begin.";

/** Instruction copy — the one line at the top of each gameplay screen naming
 *  the player's next step. Each screen picks the entry for its current step
 *  and shows nothing while no input is waited on (openings, resolution, a
 *  finished run) or while its guide is open.
 *  Register: a plain imperative naming the thing to click. */

export const INSTRUCTION = {
  encounter: {
    planet: "Choose a planet to respond",
    verb: "Choose Damage or Heal",
  },
  narrative: {
    target: "Choose a planet",
    exchange: "Choose a response",
    first: "Choose the first planet",
    second: "Choose the second planet",
    student: "Choose a student",
    teacher: "Choose a teacher",
    ready: "Press Continue to confirm",
  },
  map: {
    node: "Choose where to go next",
  },
} as const;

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
  Moon:    { lead: "Gain Light through", rule: "your least healthy planet" },
  Mercury: { lead: "Gain Light if",      rule: "effects opposing their move" },
  Venus:   { lead: "Gain Light from",    rule: "healing the other" },
  Sun:     { lead: "Gain Light through", rule: "your healthiest planet" },
  Mars:    { lead: "Gain Light from",    rule: "damaging the other" },
  Jupiter: { lead: "Gain Light if",      rule: "effects matching their move" },
  Saturn:  { lead: "Gain Light when",    rule: "their planets go dark" },
};

export const CROSSING = {
  title: "The Crossing",
  instruction: "Select a planet to act on it",
  restore: (n: number) => `Restore ${n} Health`,
  resetAll: "Reset all",
  light: (n: number) => `${n} Light`,
  cost: (n: number) => `-${n} Light`,
  gain: (n: number) => `+${n} Light`,
  releaseStat: (n: number, stat: string) => `Release ${n} ${stat}`,
  releaseAll: "Release all",
} as const;

export const CROSSING_PREVIEW = {
  gallery: "Gallery",
  title: "The Crossing · Preview",
  visit: (numeral: string) => `Start at crossing ${numeral}`,
  again: "Begin again",
};

/** The map's node cards and end-of-run controls. */
export const MAP_COPY = {
  newRun: "New Run",
  light: "Light",
  kind: {
    relational: "Relational encounter",
    narrative: "Narrative encounter",
    crossing: CROSSING.title,
  },
  enter: "Enter",
} as const;
