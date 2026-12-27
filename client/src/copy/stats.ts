import { FORTUNE_BONUS, FORTUNE_SCALE } from "@/game/fortune";

export const HEALTH = "Health";
export const FORTUNE_EFFECT = `Fortune · +${FORTUNE_BONUS} Damage and Healing`;
export const FORTUNE_ROLL = `Each lit planet rolls its Fortune out of ${FORTUNE_SCALE} at the start of each relational encounter.`;

/** Column headers of the study drop-down's stat table (PlanetStatsPanel).
 *  The gains column appears only once the run has changed one of the planet's stats. */
export const STAT_COLUMNS = {
  core: "Base",
  placement: "Place",
  gains: "Run",
  total: "Total",
} as const;
