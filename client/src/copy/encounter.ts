import type { Polarity } from "@/game/types";

/** The control that leaves a finished encounter, relational or house. */
export const ENCOUNTER_COPY = {
  continue: "Continue",
} as const;

/** The names of the two actions. */
export const ACTION_NAME: Record<Polarity, string> = {
  Testimony: "Testify",
  Affliction: "Afflict",
};
