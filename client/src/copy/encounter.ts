import type { Polarity } from "@/game/types";

/** The control that leaves a finished encounter, relational or house. */
export const ENCOUNTER_COPY = {
  continue: "Continue",
} as const;

/** The names of the two actions. */
export const ACTION_NAME: Record<Polarity, string> = {
  Testimony: "Ease",
  Affliction: "Press",
};

/** The two actions as verbs, in the line naming the Other's move ("Mars presses 12"). */
export const ACTION_VERB: Record<Polarity, string> = {
  Testimony: "eases",
  Affliction: "presses",
};
