import { isCombusted, remainingResolve } from "./combust";
import { getEffectiveStatsFromPlacement } from "./relational";
import type { Chart, PlanetName, Polarity, SideState, TurnLogEntry } from "./types";

/**
 * Light is one additive number on the lattice (MECHANICS §12), and each
 * ruler counts what that planet values: the encounter's scoring rule is keyed
 * on the ruler of the opponent's chart. Only effects on the Other's chart
 * generate Light; nothing on your own chart counts under any ruler. The star
 * canon is unchanged — a run's final Light is still the permanent mark it
 * leaves on the NFT.
 *
 * Scoring runs over normalized beats, which both the resolver's turn log
 * (`logToBeats`) and the projection preview (`projections.ts`) produce, so a
 * previewed score and a resolved one can't drift.
 */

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
  /** `magnitude` counts hits at what applied; `resolve` counts combust markers
   *  at the planet's full Resolve. */
  payout: "magnitude" | "resolve";
  /** Only your lit planet with the least (or most) remaining Resolve generates
   *  Light. */
  actor?: "least" | "most";
}

/**
 * Venus and Mars partition hits on the Other by absolute polarity; Jupiter and
 * Mercury partition them relative to the Other's announced action. The Moon
 * and the Sun count hits of either polarity, by which of your planets acts.
 * Saturn counts the Other's planets going dark.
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

/**
 * What one beat generates under a ruler. Only beats on the Other's chart
 * count, each at the polarity it landed with. Accord and Contrary compare that
 * polarity with the Other's announced action.
 */
export function beatScore(ruler: PlanetName, beat: ScoredBeat, turn: ScoreTurn): number {
  if (beat.side !== "other") return 0;
  const rule = RULER_RULES[ruler];
  const beatPolarity = beat.kind === "combust" ? "Affliction" : beat.polarity;
  if (!polarityMatches(rule.polarity, beatPolarity, turn.opponentAction)) return 0;
  if (rule.payout === "resolve") {
    return beat.kind === "combust" ? getEffectiveStatsFromPlacement(turn.other.planets[beat.target]).resolve : 0;
  }
  if (beat.kind !== "hit") return 0;
  return !rule.actor || actorMatches(rule.actor, turn) ? beat.magnitude : 0;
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

function polarityMatches(
  condition: PolarityCondition,
  beatPolarity: Polarity,
  opponentAction: Polarity,
): boolean {
  const scoring = scoringPolarity(condition, opponentAction);
  return scoring === null || beatPolarity === scoring;
}

type ScoreSide = Pick<ScoreTurn, "self" | "selfState" | "roster">;

/** The player's lit planets, and the least (or most) remaining Resolve among
 *  them. */
function litBound(actor: "least" | "most", turn: ScoreSide) {
  const remaining = (p: PlanetName) => remainingResolve(turn.self.planets[p], turn.selfState[p]);
  const lit = turn.roster.filter((p) => !isCombusted(turn.self.planets[p], turn.selfState[p]));
  return { remaining, lit, bound: (actor === "least" ? Math.min : Math.max)(...lit.map(remaining)) };
}

/** The player's lit planets with the least (or most) remaining Resolve: the
 *  ones that generate Light under the Moon (or the Sun). Planets tied for it
 *  are all returned. */
export function scoringActors(actor: "least" | "most", turn: ScoreSide): PlanetName[] {
  const { remaining, lit, bound } = litBound(actor, turn);
  return lit.filter((p) => remaining(p) === bound);
}

/** Whether the acting planet has the least (or most) remaining Resolve of the
 *  player's lit planets. Planets tied for it all match. */
function actorMatches(actor: "least" | "most", turn: ScoreTurn): boolean {
  const { remaining, bound } = litBound(actor, turn);
  return remaining(turn.playerPlanet) === bound;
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
