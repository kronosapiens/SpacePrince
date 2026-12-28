import { FORTUNE_BONUS } from "@/game/fortune";
import type { PlanetName, PlanetStats, Polarity, SignName } from "@/game/types";

export const CONTINUE = "Continue";
export const closeCardLabel = (title: string) => `Close ${title.toLowerCase()}`;

export const TITLE = {
  begin: "Begin",
  tagline: "An astrological roguelike.",
  desktopNote: "Best played on a desktop.",
};

export const SETTINGS = {
  title: "Settings",
  open: "Open settings",
  close: "Close settings",
  sound: "Sound",
  music: "Music",
  volume: (label: string) => `${label} volume`,
  muted: "Muted",
  codex: "Astral Codex",
  inspectPrince: "Inspect Prince",
  inspectPrinceHint: "Create a Prince to inspect it here.",
  devMode: "Dev mode",
  version: (commit: string) => `Alpha · ${commit}`,
};

export const CODEX_LABELS = { terms: "Terms", inPlay: "In play", seeAlso: "See also" };

/** Credits copy — the works the chorus quotes, opened from About. */
export const CREDITS = {
  title: "Credits",
  intro: "The passages that open each encounter are quoted from these works.",
  translatedBy: (translator: string) => `translated by ${translator}`,
};

export const CASTING = {
  instruction: "Cast your chart to begin.",
  date: "Date",
  time: "Time",
  place: "Place",
  submit: "Cast Chart",
  placement: (planet: PlanetName, sign: SignName) => `${planet} in ${sign}.`,
};

export const CITY_PICKER = {
  city: "City",
  latitude: "Lat",
  longitude: "Lon",
  search: "Search for a city",
  coordinates: "Enter coordinates",
  loading: "Loading places…",
  empty: "No matches.",
};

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
    student: "Choose a learning planet",
    teacher: "Choose a teaching planet",
    ready: "Press Continue to confirm",
  },
  map: {
    node: "Choose where to go next",
  },
} as const;

export const HEALTH = "Health";

export const CHART_COPY = {
  label: (name: string, other: boolean) => `${name} natal chart${other ? " (other)" : ""}`,
  reroll: "Reroll chart",
  study: (planet: PlanetName) => `Study ${planet}`,
  explain: (stat: string) => `Explain ${stat}`,
  unlocked: (planet: PlanetName) => `${planet} unlocked`,
  placement: (sign: SignName) => `in ${sign}`,
};

export const SIGN_LABELS: Record<SignName, string> = {
  Aries: "ARI", Taurus: "TAU", Gemini: "GEM", Cancer: "CAN",
  Leo: "LEO", Virgo: "VIR", Libra: "LIB", Scorpio: "SCO",
  Sagittarius: "SAG", Capricorn: "CAP", Aquarius: "AQU", Pisces: "PIS",
};

/** Stamina is maximum Health. */
export const STAT_LABEL: Record<keyof PlanetStats, string> = {
  affliction: "Damage",
  testimony: "Healing",
  resolve: "Stamina",
  luck: "Fortune",
};

export const UNIT_LABEL = { ...STAT_LABEL, health: HEALTH, light: "Light" } as const;
export type Change = { unit: keyof typeof UNIT_LABEL; value: number | "all" };

export function signedValue(value: Change["value"]): string {
  if (value === "all") return "−all";
  return value < 0 ? `−${-value}` : `+${value}`;
}

export const FORTUNE_CHANGES = [
  { unit: "affliction", value: FORTUNE_BONUS },
  { unit: "testimony", value: FORTUNE_BONUS },
] as const;
export const FORTUNE_EFFECT = `${STAT_LABEL.luck} · ` + FORTUNE_CHANGES
  .map(({ unit, value }) => `${signedValue(value)} ${STAT_LABEL[unit]}`).join(" ");

/** Column headers of the study drop-down's stat table (PlanetStatsPanel).
 *  The gains column appears only once the run has changed one of the planet's stats. */
export const STAT_COLUMNS = {
  core: "Base",
  placement: "Place",
  gains: "Run",
  total: "Total",
} as const;

export const ENCOUNTER_COPY = {
  self: "Self",
  other: "Other",
  ruler: "Ruler",
  chorus: (planet: PlanetName) => `${planet} chorus`,
} as const;

export const ACTION_NAME: Record<Polarity, string> = {
  Testimony: "Heal",
  Affliction: "Damage",
};

/** The Other's move reads "Their Mars damages for 12" or "Their Mars damages". */
export const MOVE_OWNER = "Their";
export const ACTION_VERB: Record<Polarity, string> = {
  Testimony: "heals",
  Affliction: "damages",
};

export const MOVE_AMOUNT_LEAD = "for";

/** The line over the ruler's name: how Light is generated under that ruler
 *  (`RULER_RULES` in `game/score.ts`). `lead` reads in the neutral colour,
 *  with Light in pale gold and `rule` in the ruler's colour. */
export const ENCOUNTER_RULES: Record<PlanetName, { lead: string; rule: string }> = {
  Moon:    { lead: "Gain Light through", rule: "your least healthy planet" },
  Mercury: { lead: "Gain Light through", rule: "effects opposite the other" },
  Venus:   { lead: "Gain Light from",    rule: "healing the other" },
  Sun:     { lead: "Gain Light through", rule: "your healthiest planet" },
  Mars:    { lead: "Gain Light from",    rule: "damaging the other" },
  Jupiter: { lead: "Gain Light through", rule: "effects matching the other" },
  Saturn:  { lead: "Gain Light when",    rule: "their planets go dark" },
};

const light = (amount: number) => `${amount} Light`;

export const PRINCE_COPY = {
  artwork: (name: string) => `${name} Prince artwork`,
  pastRuns: "Past runs",
  star: (run: number, score: number) => `Run ${run} · ${light(score)}`,
};

export const CROSSING = {
  title: "The Crossing",
  instruction: "Select a planet to effect it",
  resetAll: "Reset all",
  light,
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
  title: "Map",
  newRun: "New Run",
  light: UNIT_LABEL.light,
  kind: {
    relational: "Relational encounter",
    narrative: "Narrative encounter",
    crossing: CROSSING.title,
  },
  enter: "Enter",
} as const;

/** A house's name, by house number less one: the scene's heading and the map's
 *  card for a reachable narrative encounter. */
export const HOUSE_NAMES = [
  "First House", "Second House", "Third House", "Fourth House",
  "Fifth House", "Sixth House", "Seventh House", "Eighth House",
  "Ninth House", "Tenth House", "Eleventh House", "Twelfth House",
];

export const EXCHANGE = {
  light,
  leave: "Leave",
  endsRun: "No planets remain. The run ends.",
} as const;

export const HOUSE_PREVIEW = {
  title: "The twelve houses · Preview",
  gallery: "Gallery",
  link: "The twelve houses ↗",
  seed: (seed: number) => `Seed ${seed}`,
  sign: "House sign",
  startingLight: "Starting Light",
  light,
  healthy: "Healthy",
  injured: "Injured",
  redraw: "Redraw",
  reset: "Reset",
} as const;
