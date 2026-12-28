import { remainingResolve } from "./combust";
import { getEffectiveStatsFromPlacement } from "./relational";
import { logToBeats, type ScoredBeat } from "./score";
import { resolveExchange, type ExchangeInput } from "./turn";
import type { PlanetName, PlanetPlacement, PlanetState, PlanetStats, Polarity } from "./types";

/** Positive deltas spend Health, negative deltas restore it.
 *  Polarity identifies the action even when Health is already full. */
export interface ProjectedEffect {
  delta: number;
  polarity: Polarity;
  /** Houses and the Crossing can change both current Health and the stats. */
  after?: PlanetStats & { health: number };
}

export function projectPlanet(
  before: PlanetPlacement, state: PlanetState, after: PlanetPlacement, next: PlanetState,
): ProjectedEffect {
  const health = remainingResolve(after, next);
  const delta = remainingResolve(before, state) - health;
  return {
    delta,
    polarity: delta > 0 ? "Affliction" : "Testimony",
    after: { ...getEffectiveStatsFromPlacement(after), health },
  };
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
