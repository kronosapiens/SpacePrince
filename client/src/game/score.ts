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
  payout: "net" | "resolve";
  /** Only your lit planet with the least (or most) remaining Resolve generates
   *  Light. */
  actor?: "least" | "most";
}

/**
 * Venus and Mars favor a direction of net Health change. Jupiter and Mercury
 * take that direction from the Other's move. The Moon and Sun accept either
 * direction for an eligible actor. Saturn counts planets going dark.
 */
export const RULER_RULES: Record<PlanetName, ScoringRule> = {
  Moon:    { polarity: "Either",     payout: "net", actor: "least" },
  Mercury: { polarity: "Contrary",   payout: "net" },
  Venus:   { polarity: "Testimony",  payout: "net" },
  Sun:     { polarity: "Either",     payout: "net", actor: "most" },
  Mars:    { polarity: "Affliction", payout: "net" },
  Jupiter: { polarity: "Accord",     payout: "net" },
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

/** Damage and Healing cancel across the Other's whole chart, once per turn. */
export function scoreBreakdown(ruler: PlanetName, beats: ScoredBeat[], turn: ScoreTurn) {
  const rule = RULER_RULES[ruler];
  let damage = 0, healing = 0, light = 0;
  for (const beat of beats) {
    if (beat.side !== "other") continue;
    if (beat.kind === "combust") {
      if (rule.payout === "resolve") light += getEffectiveStatsFromPlacement(turn.other.planets[beat.target]).resolve;
    } else if (beat.polarity === "Affliction") damage += beat.magnitude;
    else healing += beat.magnitude;
  }
  const scoresNet = rule.payout === "net" && (!rule.actor || scoringActors(rule.actor, turn).includes(turn.playerPlanet));
  if (scoresNet) {
    const polarity = scoringPolarity(rule.polarity, turn.opponentAction);
    const net = damage - healing;
    light = polarity === null ? Math.abs(net) : Math.max(0, polarity === "Affliction" ? net : -net);
  }
  return { light, damage, healing, scoresNet };
}

export function scoreBeats(ruler: PlanetName, beats: ScoredBeat[], turn: ScoreTurn): number {
  return scoreBreakdown(ruler, beats, turn).light;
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
