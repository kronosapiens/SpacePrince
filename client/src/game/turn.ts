import { computeDirectExchange, getEffectiveStats, getEffectiveStatsFromPlacement } from "./relational";
import { getAspects, propagatedMagnitude } from "./aspects";
import { isCombusted } from "./combust";
import { cloneSideState, runChart } from "./chart";
import { encounterRuler } from "./encounter";
import { drawOpponentMove } from "./opponent-move";
import { logToBeats, turnLight } from "./score";
import { hashString, mulberry32 } from "./rng";
import type {
  Chart,
  RelationalEncounter,
  NodeOutcome,
  PlanetName,
  PlanetState,
  Polarity,
  PropagationEntry,
  Run,
  SideState,
  TurnLogEntry,
} from "./types";

export interface ExchangeInput {
  playerChart: Chart;
  opponentChart: Chart;
  playerPlanet: PlanetName;
  opponentPlanet: PlanetName;
  playerValence: Polarity;
  opponentValence: Polarity;
  playerState: SideState;
  opponentState: SideState;
  roster: PlanetName[];
}

/** The deterministic part of a turn, shared by the preview and the committed
 *  turn. Only the copies of the two sides receive the effects. */
export function resolveExchange(input: ExchangeInput) {
  const {
    playerChart, opponentChart, playerPlanet, opponentPlanet,
    playerValence, opponentValence, roster,
  } = input;
  const player = getEffectiveStats(playerChart, playerPlanet);
  const opponent = getEffectiveStats(opponentChart, opponentPlanet);
  if (
    input.playerState[playerPlanet].tension >= player.resolve ||
    input.opponentState[opponentPlanet].tension >= opponent.resolve
  ) return null;

  const playerState = cloneSideState(input.playerState);
  const opponentState = cloneSideState(input.opponentState);
  const { opponentToPlayer, playerToOpponent } = computeDirectExchange(
    playerValence, opponentValence, player, opponent,
  );
  const incoming = resolveAction(
    opponentToPlayer, opponentValence, playerState, playerChart, playerPlanet, player.resolve, "self", roster,
  );
  // The Other acts first. A planet taken to zero still conducts the hit but cannot reply.
  const outgoing = resolveAction(
    incoming.combust ? 0 : playerToOpponent, playerValence,
    opponentState, opponentChart, opponentPlanet, opponent.resolve, "other", roster,
  );
  return {
    playerState,
    opponentState,
    effects: {
      playerPlanet, opponentPlanet, playerValence, opponentValence,
      playerDelta: incoming.delta,
      opponentDelta: outgoing.delta,
      playerCombust: incoming.combust,
      opponentCombust: outgoing.combust,
      propagation: [...incoming.propagation, ...outgoing.propagation],
    },
  };
}

export interface TurnResult {
  run: Run;
  encounter: RelationalEncounter;
  log: TurnLogEntry;
  encounterEnded: boolean;
  runEnded: boolean;
}

/** The live turn's draws — deterministic per (run, encounter, turn), so the
 *  same seed replays the same fight. */
export function relationalTurnRng(run: Run, encounter: RelationalEncounter): () => number {
  return mulberry32((run.seed ^ encounter.turnIndex ^ hashString(encounter.id)) >>> 0);
}

/**
 * Resolves a single relational turn. Operates on RUN-LEVEL player state — tension
 * and combustion persist across encounters and maps within a run, and the
 * player's chart carries the run's stat gains.
 */
export function resolveTurn(
  run: Run,
  chart: Chart,
  playerPlanet: PlanetName,
  playerValence: Polarity,
  rng: () => number,
): TurnResult | null {
  const enc = run.encounter;
  if (!enc || enc.kind !== "relational" || enc.resolved) return null;
  const playerChart = runChart(chart, run);
  const opponentPlanet = enc.sequence[enc.turnIndex];
  if (!opponentPlanet) return null;
  const exchange = resolveExchange({
    playerChart, opponentChart: enc.opponentChart, playerPlanet, opponentPlanet,
    playerValence, opponentValence: enc.opponentActions[enc.turnIndex] ?? "Affliction",
    playerState: run.state, opponentState: enc.opponentState, roster: enc.roster,
  });
  if (!exchange) return null;
  const { playerState: playerStateMap, opponentState: opponentStateMap, effects } = exchange;

  const log: TurnLogEntry = {
    id: `turn_${enc.id}_${enc.turnIndex}_${Date.now()}`,
    turnIndex: enc.turnIndex,
    ...effects,
    lightGain: 0,
  };
  // Scored after the log is built: the rule is keyed on the encounter's ruler
  // and reads the whole turn as beats (`score.ts`), beside the player's side
  // as it stood before the turn — `run.state`, not the clone resolved above.
  log.lightGain = turnLight(log, encounterRuler(enc), {
    self: playerChart,
    other: enc.opponentChart,
    selfState: run.state,
    roster: enc.roster,
  });

  // Draw the next turn's precommit — planet + verb. This is the relational encounter's only
  // randomness (MECHANICS §7): the resolution above is deterministic, and the
  // roll here decides what is *revealed* next, riding the same resolution.
  const nextTurnIndex = enc.turnIndex + 1;
  // Only the fielded roster matters (mirrored matchup, MECHANICS §11.1): the
  // opponent re-draws from its roster, and the encounter/run end when those
  // planets are spent — never the unfielded ones.
  const allOppCombusted = enc.roster.every((p) =>
    isCombusted(enc.opponentChart.planets[p], opponentStateMap[p]),
  );
  // The run ends when every planet the player has *fielded* this run is combust;
  // unlocked tier == roster, so locked planets (never sent) don't keep it alive.
  const runEnded = enc.roster.every((p) =>
    isCombusted(playerChart.planets[p], playerStateMap[p]),
  );
  // A run that ends during a relational encounter ends the encounter with it.
  const encounterEnded = nextTurnIndex >= enc.sequence.length || allOppCombusted || runEnded;
  const newSequence = [...enc.sequence];
  const newOpponentActions = [...enc.opponentActions];
  if (!encounterEnded) {
    // An encounter still running has a lit opponent planet to pick.
    const selectable = enc.roster.filter(
      (p) => !isCombusted(enc.opponentChart.planets[p], opponentStateMap[p]),
    );
    const next = drawOpponentMove(
      enc.opponentChart, opponentStateMap, selectable, encounterRuler(enc), rng, playerValence,
    );
    newSequence[nextTurnIndex] = next.planet;
    newOpponentActions[nextTurnIndex] = next.action;
  }

  const updatedEnc: RelationalEncounter = {
    ...enc,
    opponentState: opponentStateMap,
    sequence: newSequence,
    opponentActions: newOpponentActions,
    turnIndex: nextTurnIndex,
    log: [log, ...enc.log].slice(0, 24),
    resolved: encounterEnded,
  };

  // `over` is derived (isOver), never stored: we surface `runEnded` for callers
  // and let the unlock tier decide when the run actually ends.
  const updatedRun: Run = {
    ...run,
    state: playerStateMap,
    light: run.light + log.lightGain,
    encounter: updatedEnc,
  };
  // An ended encounter leaves its outcome on the map, as `resolveNarrative` does.
  if (encounterEnded) {
    const nodeId = run.map.currentNodeId;
    const outcome: NodeOutcome = {
      nodeId,
      kind: "relational",
      summary: `Encounter · ${enc.opponentChart.name}`,
      lightDelta: updatedEnc.log.reduce((sum, entry) => sum + entry.lightGain, 0),
      combusts: updatedEnc.log.flatMap(logToBeats)
        .filter((beat) => beat.side === "self" && beat.kind === "combust")
        .map((beat) => beat.target),
    };
    updatedRun.map = { ...run.map, outcomes: { ...run.map.outcomes, [nodeId]: outcome } };
  }

  return { run: updatedRun, encounter: updatedEnc, log, encounterEnded, runEnded };
}

function resolveAction(
  amount: number,
  valence: Polarity,
  side: SideState,
  chart: Chart,
  active: PlanetName,
  resolve: number,
  sideTag: "self" | "other",
  roster: PlanetName[],
) {
  const delta = applyEffect(side[active], valence, amount, resolve);
  // Each aspect carries its share of the original amount, even on a finishing hit.
  const propagation = propagate(side, chart, active, valence, amount, sideTag, roster);
  return { delta, combust: side[active].tension >= resolve, propagation };
}

/** Tension is bounded on both sides (MECHANICS §8, §10): testimony clamps
 *  at zero, affliction caps at Resolve. Returns the amount that actually
 *  applied — a finishing blow reports only what it took to reach the line.
 *  Callers guard combusted targets; the Resolve check here is the backstop
 *  (a combusted planet holds at its Resolve and takes nothing, §10). */
function applyEffect(state: PlanetState, polarity: Polarity, raw: number, resolve: number): number {
  if (raw <= 0 || state.tension >= resolve) return 0;
  if (polarity === "Testimony") {
    const before = state.tension;
    state.tension = Math.max(0, state.tension - raw);
    return before - state.tension;
  }
  const before = state.tension;
  state.tension = Math.min(resolve, state.tension + raw);
  return state.tension - before;
}

function propagate(
  side: SideState,
  chart: Chart,
  active: PlanetName,
  polarity: Polarity,
  amount: number,
  sideTag: "self" | "other",
  roster: PlanetName[],
): PropagationEntry[] {
  if (amount <= 0) return [];
  const aspects = getAspects(chart).filter((a) => a.from === active);
  if (aspects.length === 0) return [];
  const out: PropagationEntry[] = [];
  for (const a of aspects) {
    // Only fielded planets conduct (MECHANICS §11.1): the roster is what is
    // sent and drawn solid, and the chart draws its aspect web among the
    // roster alone. A ghost takes nothing and passes nothing on.
    if (!roster.includes(a.to)) continue;
    const target = side[a.to];
    const targetPlacement = chart.planets[a.to];
    if (isCombusted(targetPlacement, target)) continue;
    const magnitude = propagatedMagnitude(amount, a);
    if (magnitude <= 0) continue;
    const inverted = a.num < 0;
    const effPolarity: Polarity = inverted
      ? polarity === "Testimony" ? "Affliction" : "Testimony"
      : polarity;
    const delta = applyEffect(target, effPolarity, magnitude, getEffectiveStatsFromPlacement(targetPlacement).resolve);
    // The target was live before the ripple, so at its Resolve now means it just went.
    const combust = isCombusted(targetPlacement, target);
    out.push({
      side: sideTag,
      source: active,
      target: a.to,
      delta: effPolarity === "Testimony" ? -delta : delta,
      polarity: effPolarity,
      note: `${a.aspect} ${inverted ? "inverts" : "flows"}${delta === 0 ? " (no effect)" : ""}`,
    });
    if (combust) {
      out.push({
        side: sideTag,
        source: active,
        target: a.to,
        delta: 0,
        polarity: "Affliction",
        note: "Combusts",
      });
    }
  }
  return out;
}
