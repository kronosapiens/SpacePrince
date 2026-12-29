import { isCombusted, remainingResolve } from "./combust";
import { getEffectiveStatsFromPlacement } from "./relational";
import type { Chart, PlanetName, Polarity, SideState, TurnLogEntry } from "./types";

/** Both the projection and the resolver use the changes that actually landed. */
export type ScoredBeat =
  | {
      kind: "hit";
      side: "self" | "other";
      target: PlanetName;
      polarity: Polarity;
      magnitude: number;
    }
  | { kind: "combust"; side: "self" | "other"; target: PlanetName };

export type PolarityCondition = Polarity | "Either" | "Contrary" | "Accord";

export interface ScoringRule {
  polarity: PolarityCondition;
  payout: "magnitude" | "resolve";
  /** Only your lit planet with the least (or most) remaining Resolve generates
   *  Light. */
  actor?: "least" | "most";
}

/**
 * Venus and Mars count Healing and Damage respectively. Jupiter and Mercury
 * follow the Other's move. The Moon and Sun count both effects for an
 * eligible actor. Saturn counts planets going dark.
 */
export const RULER_RULES: Record<PlanetName, ScoringRule> = {
  Moon:    { polarity: "Either",     payout: "magnitude", actor: "least" },
  Mercury: { polarity: "Contrary",   payout: "magnitude" },
  Venus:   { polarity: "Testimony",  payout: "magnitude" },
  Sun:     { polarity: "Either",     payout: "magnitude", actor: "most" },
  Mars:    { polarity: "Affliction", payout: "magnitude" },
  Jupiter: { polarity: "Accord",     payout: "magnitude" },
  Saturn:  { polarity: "Affliction", payout: "resolve" },
};

/** What the scorer reads beside the beats, all of it as it stood before the
 *  turn resolved. */
export interface ScoreTurn {
  /** The player's run chart, for the Resolve of their planets. */
  self: Chart;
  other: Chart;
  /** The player's tension before the turn. */
  selfState: SideState;
  /** The fielded planets; only the lit ones are compared for least and most. */
  roster: PlanetName[];
  playerPlanet: PlanetName;
  /** The Other's announced action. */
  opponentAction: Polarity;
}

/** The polarity on the Other that generates Light under a condition, given
 *  their announced action: the opposite of it under Contrary, the same under
 *  Accord. Null when either polarity does. */
export function scoringPolarity(condition: PolarityCondition, opponentAction: Polarity): Polarity | null {
  if (condition === "Either") return null;
  if (condition === "Accord") return opponentAction;
  if (condition === "Contrary") return opponentAction === "Testimony" ? "Affliction" : "Testimony";
  return condition;
}

type ScoreSide = Pick<ScoreTurn, "self" | "selfState" | "roster">;

/** The player's lit planets with the least (or most) remaining Resolve: the
 *  ones that generate Light under the Moon (or the Sun). Planets tied for it
 *  are all returned. */
export function scoringActors(actor: "least" | "most", turn: ScoreSide): PlanetName[] {
  const remaining = (p: PlanetName) => remainingResolve(turn.self.planets[p], turn.selfState[p]);
  const lit = turn.roster.filter((p) => !isCombusted(turn.self.planets[p], turn.selfState[p]));
  const bound = (actor === "least" ? Math.min : Math.max)(...lit.map(remaining));
  return lit.filter((p) => remaining(p) === bound);
}

/** Each effect on the Other scores independently, after inversion and Health limits. */
export function beatScore(ruler: PlanetName, beat: ScoredBeat, turn: ScoreTurn): number {
  if (beat.side !== "other") return 0;
  const rule = RULER_RULES[ruler];
  if (rule.payout === "resolve") {
    return beat.kind === "combust" ? getEffectiveStatsFromPlacement(turn.other.planets[beat.target]).resolve : 0;
  }
  if (beat.kind !== "hit") return 0;
  const polarity = scoringPolarity(rule.polarity, turn.opponentAction);
  if (polarity && beat.polarity !== polarity) return 0;
  if (rule.actor && !scoringActors(rule.actor, turn).includes(turn.playerPlanet)) return 0;
  return beat.magnitude;
}

export function scoreBeats(ruler: PlanetName, beats: ScoredBeat[], turn: ScoreTurn): number {
  return beats.reduce((sum, beat) => sum + beatScore(ruler, beat, turn), 0);
}

/**
 * The turn log as beats, in the order the UI replays them
 * (`useRelationalAnimation.ts`): phase 1 on your chart, then phase 2 on the
 * opponent's. Within a phase — the direct hit, the propagation hops with each
 * hop's combust marker, then the struck planet's own combust ripple.
 */
export function logToBeats(
  entry: Omit<TurnLogEntry, "id" | "turnIndex" | "lightGain">,
): ScoredBeat[] {
  const beats: ScoredBeat[] = [];
  const phase = (
    side: "self" | "other",
    target: PlanetName,
    polarity: Polarity,
    magnitude: number,
    combust: boolean,
  ) => {
    beats.push({ kind: "hit", side, target, polarity, magnitude });
    for (const p of entry.propagation) {
      if (p.side !== side) continue;
      if (p.note === "Combusts") beats.push({ kind: "combust", side, target: p.target });
      else
        beats.push({
          kind: "hit",
          side,
          target: p.target,
          polarity: p.polarity,
          magnitude: Math.abs(p.delta),
        });
    }
    if (combust) beats.push({ kind: "combust", side, target });
  };

  phase(
    "self", entry.playerPlanet, entry.opponentValence,
    entry.playerDelta, entry.playerCombust ?? false,
  );
  phase(
    "other", entry.opponentPlanet, entry.playerValence,
    entry.opponentDelta, entry.opponentCombust ?? false,
  );
  return beats;
}

/** The Light a resolved turn generates. `before` is the player's side as it
 *  stood before the turn; the acting planet and the Other's action come from
 *  the log entry. */
export function turnLight(
  entry: TurnLogEntry,
  ruler: PlanetName,
  before: Omit<ScoreTurn, "playerPlanet" | "opponentAction">,
): number {
  return scoreBeats(ruler, logToBeats(entry), {
    ...before,
    playerPlanet: entry.playerPlanet,
    opponentAction: entry.opponentValence,
  });
}
