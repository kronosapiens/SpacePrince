import { directAmount, getEffectiveStatsFromPlacement } from "./relational";
import { getAspects, propagatedMagnitude } from "./aspects";
import { isCombusted, newlyCombusted } from "./combust";
import { cloneSideState, runChart } from "./chart";
import { encounterRuler } from "./encounter";
import { drawOpponentMove } from "./opponent-move";
import { turnLight } from "./score";
import { hashString, mulberry32 } from "./rng";
import type {
  Chart,
  RelationalEncounter,
  NodeOutcome,
  PlanetName,
  PlanetPlacement,
  PlanetStats,
  PlanetState,
  Polarity,
  PropagationEntry,
  Run,
  SideState,
  TurnLogEntry,
} from "./types";

const ZERO_STATS = { affliction: 0, testimony: 0, resolve: 0, luck: 0 };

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
  const playerPlacement = playerChart.planets[playerPlanet];
  if (isCombusted(playerPlacement, run.state[playerPlanet])) return null;
  const opponentPlanet = enc.sequence[enc.turnIndex];
  if (!opponentPlanet) return null;
  const opponentValence = enc.opponentActions[enc.turnIndex] ?? "Affliction";

  const playerStateMap = cloneSideState(run.state);
  const opponentStateMap = cloneSideState(enc.opponentState);
  const opponentPlacement = enc.opponentChart.planets[opponentPlanet];

  // Sequential resolution (MECHANICS §6): the opponent's announced action lands
  // on your chart first (phase 1), then yours lands on theirs (phase 2). Phase 2
  // reads the post-phase-1 state, so a phase-1 blow that combusts your acting
  // planet preempts — zeroes — your action.
  const opponentEff = isCombusted(opponentPlacement, opponentStateMap[opponentPlanet])
    ? ZERO_STATS
    : getEffectiveStatsFromPlacement(opponentPlacement);
  const phase1 = resolveAction(
    opponentEff, opponentValence,
    playerStateMap, playerChart, playerPlanet, playerPlacement, "self", enc.roster,
  );

  const playerEff = isCombusted(playerPlacement, playerStateMap[playerPlanet])
    ? ZERO_STATS
    : getEffectiveStatsFromPlacement(playerPlacement);
  const phase2 = resolveAction(
    playerEff, playerValence,
    opponentStateMap, enc.opponentChart, opponentPlanet, opponentPlacement, "other", enc.roster,
  );

  const playerDelta = phase1.delta;
  const opponentDelta = phase2.delta;
  const playerCombust = phase1.combust;
  const opponentCombust = phase2.combust;
  // Your chart (phase 1) before the opponent's (phase 2) — the order the UI replays.
  const propagation = [...phase1.propagation, ...phase2.propagation];

  const log: TurnLogEntry = {
    id: `turn_${enc.id}_${enc.turnIndex}_${Date.now()}`,
    turnIndex: enc.turnIndex,
    playerPlanet,
    opponentPlanet,
    playerValence,
    opponentValence,
    playerDelta,
    opponentDelta,
    playerCombust,
    opponentCombust,
    propagation,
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
      // Necessity records every initially lit planet; none revive during relational.
      // Keep final-turn losses too for older saves without a complete opening record.
      combusts: [...new Set([
        ...(enc.selfNecessity ?? []).filter(({ planet }) => isCombusted(playerChart.planets[planet], playerStateMap[planet])).map(({ planet }) => planet),
        ...newlyCombusted(playerChart, run.state, playerStateMap),
      ])],
    };
    updatedRun.map = { ...run.map, outcomes: { ...run.map.outcomes, [nodeId]: outcome } };
  }

  return { run: updatedRun, encounter: updatedEnc, log, encounterEnded, runEnded };
}

/**
 * Resolves one side's action against the other. Fully deterministic — no rolls
 * (MECHANICS §7). The acting planet's stats (`attackerEff`) set the magnitude;
 * the effect lands on `side`'s active planet and propagates through the fielded
 * planets of `chart` — one `roster` serves both charts, since the opponent's
 * mirrors the player's unlock tier (MECHANICS §11.1).
 * The same per-direction base stat the projection preview uses (relational.ts
 * `computeDirectExchange`), so they don't drift. Sequenced by the caller —
 * phase 1 (the opponent's action) before phase 2 (yours).
 */
function resolveAction(
  attackerEff: PlanetStats,
  valence: Polarity,
  side: SideState,
  chart: Chart,
  active: PlanetName,
  placement: PlanetPlacement,
  sideTag: "self" | "other",
  roster: PlanetName[],
) {
  const amount = directAmount(attackerEff, valence);
  const wasCombusted = isCombusted(placement, side[active]);
  const delta = wasCombusted
    ? 0
    : applyEffect(side[active], valence, amount, getEffectiveStatsFromPlacement(placement).resolve);
  // Combustion is resolved before propagation: a planet destroyed by the blow
  // can't conduct it onward, so `propagate`'s combusted guard short-circuits.
  const combust = !wasCombusted && isCombusted(placement, side[active]);
  const propagation = propagate(side, chart, active, valence, amount, sideTag, roster);
  return { amount, delta, combust, propagation };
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
  if (isCombusted(chart.planets[active], side[active])) return [];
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
