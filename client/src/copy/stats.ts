import { FORTUNE_BONUS, FORTUNE_SCALE } from "@/game/fortune";
import { DRAFT_HOUSES } from "@/routes";

export const FORTUNE_EFFECT = {
  relational: `Fortune · +${FORTUNE_BONUS} Damage and Healing`,
  narrative: `Fortune · Save ${FORTUNE_BONUS} on fixed Health costs`,
} as const;

export const FORTUNE_ROLL = DRAFT_HOUSES
  ? `Each lit planet rolls its Fortune out of ${FORTUNE_SCALE} at the start of each relational encounter.`
  : `Each of your lit planets rolls its Fortune out of ${FORTUNE_SCALE} on entry.`;

/** Column headers of the study drop-down's stat table (PlanetStatsPanel).
 *  The gains column appears only once the run has changed one of the planet's stats. */
export const STAT_COLUMNS = {
  core: "Base",
  placement: "Place",
  gains: "Run",
  total: "Total",
} as const;
