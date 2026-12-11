import type { Polarity } from "@/game/types";

/** The control that leaves a finished encounter, relational or house. */
export const ENCOUNTER_COPY = {
  continue: "Continue",
} as const;

/** The names of the two actions. */
export const ACTION_NAME: Record<Polarity, string> = {
  Testimony: "Heal",
  Affliction: "Damage",
};

/** The word that opens the line naming the Other's move and says whose planet
 *  acts ("Their Mars damages for 12"). */
export const MOVE_OWNER = "Their";

/** The two actions as verbs, in the line naming the Other's move ("Their Mars damages for 12"). */
export const ACTION_VERB: Record<Polarity, string> = {
  Testimony: "heals",
  Affliction: "damages",
};

/** The word before the amount in that line. It goes with the amount, so the
 *  line still reads when no amount is shown ("Their Mars damages"). */
export const MOVE_AMOUNT_LEAD = "for";
