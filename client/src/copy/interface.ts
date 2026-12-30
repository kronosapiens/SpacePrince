import { FORTUNE_BONUS } from "@/game/fortune";
import { ACTION_STATS, type StatRow } from "@/game/relational";
import type { PlanetName, PlanetStats, Polarity, SignName } from "@/game/types";

export const CONTINUE = "Continue";
export const closeCardLabel = (title: string) => `Close ${title.toLowerCase()}`;

export const TITLE = {
  begin: "Begin",
  tagline: "An astrological roguelike",
  desktopNote: "Best played on a desktop",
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
  inspectChart: "Inspect Chart",
  inspectChartHint: "Create a Prince to inspect your chart here.",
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

export const HEALTH = "Health";

export const CHART_COPY = {
  label: (name: string, other: boolean) => `${name} natal chart${other ? " (other)" : ""}`,
  reroll: "Reroll chart",
  study: (planet: PlanetName) => `Study ${planet}`,
  showDescription: "Show planet description",
  showSignDescription: "Show sign description",
  explain: (term: string) => `Explain ${term}`,
  revealed: (planet: PlanetName) => `${planet} revealed`,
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

export const FORTUNE_EFFECT = `${STAT_LABEL.luck} · ` + ACTION_STATS
  .map(({ key }) => `${signedValue(FORTUNE_BONUS)} ${STAT_LABEL[key]}`).join(" ");

/** Column headers of the planet study table. */
export const STAT_COLUMNS = {
  core: "Base",
  placement: "Place",
  gains: "Run",
  bonus: STAT_LABEL.luck,
  total: "Total",
} as const;

export type StatColumn = Exclude<keyof typeof STAT_COLUMNS, "total">;

export function statValueLabel(row: StatRow, column: StatColumn): string {
  return `${STAT_COLUMNS[column]} ${STAT_LABEL[row.key]} ${row[column]}`;
}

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

export const MOVE_OWNER = "Their";
export const ACTION_VERB: Record<Polarity, string> = {
  Testimony: "heals",
  Affliction: "damages",
};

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

export function romanNumeral(number: number): string {
  let numeral = "";
  for (const [value, symbol] of [
    [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"],
    [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
  ] as const) {
    numeral += symbol.repeat(Math.floor(number / value));
    number %= value;
  }
  return numeral;
}

export const PRINCE_COPY = {
  artwork: (name: string) => `${name} Prince artwork`,
  unrevealed: "Unrevealed",
  revealCondition: (count: number) => `Revealed after ${count} relational encounter${count === 1 ? "" : "s"}.`,
  formats: ["svg", "png"] as const,
  downloadLabel: (format: string, retry: boolean) =>
    `${retry ? "Retry downloading" : "Download"} chart as ${format.toUpperCase()}`,
  retry: (format: string) => `Retry ${format}`,
  pastRuns: "Past journeys",
  star: (run: number, score: number) => `Journey ${run} · ${light(score)}`,
  runTitle: (run: number) => `Journey ${romanNumeral(run)}`,
  completed: "You completed all seven maps.",
  wentDark: (map: number, ruler?: string) =>
    `Your chart went dark on Map ${romanNumeral(map)}${ruler ? ` under ${ruler}` : ""}.`,
};

export const CROSSING = {
  title: "The Crossing",
  instruction: "Select a planet to effect it",
  resetAll: "Reset all",
  releaseAll: "Release all",
} as const;

export const CROSSING_PREVIEW = {
  gallery: "Gallery",
  title: "The Crossing · Preview",
  visit: (numeral: string) => `Start at crossing ${numeral}`,
};

/** The map's accessible labels and end-of-run controls. */
export const MAP_COPY = {
  title: "Map",
  titleScreen: "Title Screen",
  kind: {
    relational: "Relational encounter",
    narrative: "Narrative encounter",
    crossing: CROSSING.title,
  },
} as const;

/** The scene heading by house number less one. */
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
