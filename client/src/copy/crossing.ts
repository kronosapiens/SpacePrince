import { DRAFT_HOUSES } from "@/routes";

export const CROSSING = {
  title: "The Crossing",
  instruction: "Select a planet to act on it",
  restore: (n: number) => `Restore ${n} Health`,
  resetAll: "Reset all",
  light: (n: number) => `${n} Light`,
  cost: (n: number) => `−${n} Light`,
  gain: (n: number) => `+${n} Light`,
  releaseStat: (n: number, stat: string) => `Release ${n} ${stat}`,
  maxHealth: DRAFT_HOUSES ? "Constitution" : "max Health",
  releaseAll: "Release all",
} as const;

export const CROSSING_PREVIEW = {
  gallery: "Gallery",
  title: "The Crossing · Preview",
  visit: (numeral: string) => `Start at crossing ${numeral}`,
  again: "Begin again",
};
