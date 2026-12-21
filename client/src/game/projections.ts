import { logToBeats, type ScoredBeat } from "./score";
import { resolveExchange, type ExchangeInput } from "./turn";
import type { PlanetName, Polarity } from "./types";

/** Per-planet projection: the polarity (so the arc can be colored even
 *  when the numeric delta clamps to zero — e.g. testimony on a planet
 *  already at 0 tension) and the actual delta after clamping. */
export interface ProjectedEffect {
  delta: number;
  polarity: Polarity;
}

export interface ProjectedEffectsBySide {
  self: Partial<Record<PlanetName, ProjectedEffect>>;
  other: Partial<Record<PlanetName, ProjectedEffect>>;
  beats: ScoredBeat[];
}

const EMPTY: ProjectedEffectsBySide = { self: {}, other: {}, beats: [] };

export function computeProjectedEffects(input: ExchangeInput): ProjectedEffectsBySide {
  const exchange = resolveExchange(input);
  if (!exchange) return EMPTY;

  const { effects } = exchange;
  const beats = logToBeats(effects);
  const projected: ProjectedEffectsBySide = { self: {}, other: {}, beats };
  for (const beat of beats) {
    if (beat.kind !== "hit") continue;
    // A preempted reply generates a zero beat, but no action to show.
    if (beat.side === "other" && effects.playerCombust) continue;
    // Keep zero-effect healing visible even on a planet already at full Health.
    if (beat.magnitude === 0 && beat.polarity === "Affliction") continue;
    const delta = beat.polarity === "Testimony" && beat.magnitude > 0 ? -beat.magnitude : beat.magnitude;
    projected[beat.side][beat.target] = { delta, polarity: beat.polarity };
  }
  return projected;
}
