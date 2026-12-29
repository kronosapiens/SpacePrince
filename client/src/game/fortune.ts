import { getEffectiveStats } from "./relational";
import { hashString, mulberry32 } from "./rng";
import type { Chart, PlanetName, SideState } from "./types";

export { FORTUNE_BONUS } from "./data";
export const FORTUNE_SCALE = 360;

/** Each chart has its own stream, separate from the opening move. Each fielded planet
 *  has its own draw even if an earlier planet has gone dark. */
export function rollFortune(
  chart: Chart, state: SideState, roster: readonly PlanetName[], seed: number, side: "self" | "other" = "self",
): PlanetName[] {
  const rng = mulberry32(hashString(side === "self" ? `fortune_${seed}` : `fortune_other_${seed}`));
  return roster.filter((planet) => {
    const { resolve, luck } = getEffectiveStats(chart, planet);
    const roll = rng() * FORTUNE_SCALE;
    return state[planet].tension < resolve && roll < luck;
  });
}
