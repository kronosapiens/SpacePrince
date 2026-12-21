import { CROSSING } from "./crossing";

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
