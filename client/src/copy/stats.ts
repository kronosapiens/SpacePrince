/** Column headers of the study drop-down's stat table (PlanetStatsPanel).
 *  The gains column appears only once the run has changed one of the planet's stats. */
export const STAT_COLUMNS = {
  core: "Base",
  placement: "Place",
  gains: "Run",
  total: "Total",
} as const;
