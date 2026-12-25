import { useCallback, useEffect, useRef, useState } from "react";
import { aspectKey } from "@/components/Chart";
import { playCombust, playStrike } from "@/audio/engine";
import { encounterRuler } from "@/game/encounter";
import type { ProjectedEffect } from "@/game/projections";
import { timings } from "@/svg/timings";
import type {
  RelationalEncounter,
  PlanetName,
  Polarity,
  Run,
  SideState,
  TurnLogEntry,
} from "@/game/types";

// ── Types ───────────────────────────────────────────────────────────────

interface FlagPair<T> {
  self: ReadonlySet<T>;
  other: ReadonlySet<T>;
}

/** Planets that took an effect this beat, mapped to the polarity they
 *  received. Heal (testimony) vs harm (affliction) drive the glyph's
 *  in-place valence bloom. */
export type EffectMap = ReadonlyMap<PlanetName, Polarity>;

export type ProjectionDeltas = Partial<Record<PlanetName, ProjectedEffect>>;

export interface RelationalAnimationState {
  selfState: SideState;
  otherState: SideState;
  playerPlanet: PlanetName;
  opponentPlanet: PlanetName;
  /** The verb the player committed. Constant for the whole playback, like
   *  `playerPlanet`. The opponent's needs no equivalent — its precommit sits in
   *  `encounter.opponentActions[turnIndex]` and that slot isn't overwritten. */
  playerValence: Polarity;
  turnIndex: number;
  /** The pre-turn total until the last effect lands on the Other. */
  runningLight: number;
  lightAwarded: boolean;
  activePropagationKeys: FlagPair<string>;
  actionPulse: { player: PlanetName | null; opponent: PlanetName | null };
  effectPlanets: { self: EffectMap; other: EffectMap };
  combustingPlanets: FlagPair<PlanetName>;
  /** Snapshot of the per-planet projection deltas captured at commit, so
   *  the projected arcs can persist through the animation rather than
   *  vanishing all at once. */
  projectedDeltas: { self: ProjectionDeltas; other: ProjectionDeltas } | null;
  /** Planets whose projection has been "consumed" — once their effect
   *  pulse fires, the projected arc for that planet stops rendering.
   *  Accumulates only; never cleared until the animation ends. */
  consumedProjections: FlagPair<PlanetName>;
  epoch: number;
}

export const EMPTY_PROPAGATION_KEYS: FlagPair<string> = {
  self: new Set(),
  other: new Set(),
};
export const EMPTY_PLANET_SET: ReadonlySet<PlanetName> = new Set();
export const EMPTY_EFFECT_MAP: EffectMap = new Map();

// ── Hook ────────────────────────────────────────────────────────────────

interface Playback {
  entry: TurnLogEntry;
  previousRun: Run;
  previousEncounter: RelationalEncounter;
  projectedDeltas?: RelationalAnimationState["projectedDeltas"];
}

export interface RelationalAnimationApi {
  /** Snapshot of in-flight animation, or null when idle. */
  animation: RelationalAnimationState | null;
  /** Begin choreographing a turn — call after the turn is committed (so
   *  display falls back to the new committed state when animation ends). */
  start(args: Playback): void;
  /** Snap to final state and clear all scheduled timeouts. */
  skip(): void;
}

export function useRelationalAnimation(): RelationalAnimationApi {
  const [animation, setAnimation] = useState<RelationalAnimationState | null>(null);
  const timeoutIds = useRef<number[]>([]);

  // Cleanup on unmount.
  useEffect(() => {
    return () => {
      timeoutIds.current.forEach((id) => window.clearTimeout(id));
      timeoutIds.current = [];
    };
  }, []);

  const skip = useCallback(() => {
    timeoutIds.current.forEach((id) => window.clearTimeout(id));
    timeoutIds.current = [];
    setAnimation(null);
  }, []);

  const start = useCallback((args: Playback) => {
    runScheduler({ ...args, setAnimation, timeoutIds });
  }, []);

  return { animation, start, skip };
}

// ── Scheduler ───────────────────────────────────────────────────────────

function addToFlag<T>(set: ReadonlySet<T>, value: T): ReadonlySet<T> {
  if (set.has(value)) return set;
  const next = new Set(set);
  next.add(value);
  return next;
}

function removeFromFlag<T>(set: ReadonlySet<T>, value: T): ReadonlySet<T> {
  if (!set.has(value)) return set;
  const next = new Set(set);
  next.delete(value);
  return next;
}

function addToEffect(map: EffectMap, planet: PlanetName, polarity: Polarity): EffectMap {
  const next = new Map(map);
  next.set(planet, polarity);
  return next;
}

function removeFromEffect(map: EffectMap, planet: PlanetName): EffectMap {
  if (!map.has(planet)) return map;
  const next = new Map(map);
  next.delete(planet);
  return next;
}

function cloneSide(state: SideState): SideState {
  const out = {} as SideState;
  for (const [planet, value] of Object.entries(state) as Array<
    [PlanetName, SideState[PlanetName]]
  >) {
    out[planet] = { ...value };
  }
  return out;
}

function cloneAnimation(state: RelationalAnimationState): RelationalAnimationState {
  return {
    ...state,
    selfState: cloneSide(state.selfState),
    otherState: cloneSide(state.otherState),
  };
}

function applyDelta(state: SideState, planet: PlanetName, delta: number) {
  state[planet].tension = Math.max(0, state[planet].tension + delta);
}

function runScheduler(args: Playback & {
  setAnimation: (
    update:
      | RelationalAnimationState
      | null
      | ((prev: RelationalAnimationState | null) => RelationalAnimationState | null),
  ) => void;
  timeoutIds: { current: number[] };
}) {
  const { entry, previousRun, previousEncounter, projectedDeltas = null, setAnimation, timeoutIds } = args;
  timeoutIds.current.forEach((id) => window.clearTimeout(id));
  timeoutIds.current = [];
  const timing = timings().turn;

  const ruler = encounterRuler(previousEncounter);

  const updateAnimation = (
    fn: (state: RelationalAnimationState) => RelationalAnimationState,
  ) => {
    setAnimation((prev) => (prev ? fn(prev) : prev));
  };
  const schedule = (fn: () => void, delay: number) => {
    const id = window.setTimeout(fn, delay);
    timeoutIds.current.push(id);
  };

  setAnimation({
    selfState: cloneSide(previousRun.state),
    otherState: cloneSide(previousEncounter.opponentState),
    playerPlanet: entry.playerPlanet,
    opponentPlanet: entry.opponentPlanet,
    playerValence: entry.playerValence,
    turnIndex: previousEncounter.turnIndex,
    runningLight: previousRun.light,
    lightAwarded: false,
    activePropagationKeys: EMPTY_PROPAGATION_KEYS,
    actionPulse: { player: null, opponent: null },
    effectPlanets: { self: EMPTY_EFFECT_MAP, other: EMPTY_EFFECT_MAP },
    combustingPlanets: { self: EMPTY_PLANET_SET, other: EMPTY_PLANET_SET },
    projectedDeltas,
    consumedProjections: { self: EMPTY_PLANET_SET, other: EMPTY_PLANET_SET },
    epoch: previousEncounter.turnIndex,
  });

  // Each planet's direct delta carries the sign of the action it *received*:
  // the player's planet took the opponent's valence, and vice versa.
  const selfSign = entry.opponentValence === "Testimony" ? -1 : 1;
  const otherSign = entry.playerValence === "Testimony" ? -1 : 1;
  const propagationSteps = entry.propagation.filter((p) => p.target);
  const playerSteps = propagationSteps.filter((s) => s.side === "self");
  const opponentSteps = propagationSteps.filter((s) => s.side === "other");

  // Schedule one side's full resolution beat (primary hit + propagation +
  // any action-planet combust ripple) at the given base time. Returns the
  // moment the side's last visual finishes — caller uses that to chain
  // the opponent's chart after the player's.
  const schedulePhase = (args: {
    base: number;
    side: "self" | "other";
    actionPlanet: PlanetName;
    actionDelta: number;
    actionCombust: boolean;
    sign: number;
    steps: typeof propagationSteps;
  }): number => {
    const { base, side, actionPlanet, actionDelta, actionCombust, sign, steps } = args;
    const isSelf = side === "self";
    // The action planet receives the opposing valence: sign < 0 means the hit
    // resolved tension (testimony/heal), sign > 0 means it added (affliction/harm).
    const receivedPolarity: Polarity = sign < 0 ? "Testimony" : "Affliction";

    // Primary direct phase — apply delta, light action-glow, effect.
    schedule(() => {
      playStrike(ruler, actionPlanet);
      updateAnimation((state) => {
        const next = cloneAnimation(state);
        if (isSelf) applyDelta(next.selfState, actionPlanet, actionDelta * sign);
        else applyDelta(next.otherState, actionPlanet, actionDelta * sign);
        next.actionPulse = isSelf
          ? { ...next.actionPulse, player: actionPlanet }
          : { ...next.actionPulse, opponent: actionPlanet };
        next.effectPlanets = {
          ...next.effectPlanets,
          [side]: addToEffect(next.effectPlanets[side], actionPlanet, receivedPolarity),
        };
        next.consumedProjections = {
          ...next.consumedProjections,
          [side]: addToFlag(next.consumedProjections[side], actionPlanet),
        };
        return next;
      });
    }, base + timing.primaryDelay);

    // Clear primary effect pulse before propagation begins.
    schedule(() => {
      updateAnimation((state) => ({
        ...state,
        effectPlanets: {
          ...state.effectPlanets,
          [side]: removeFromEffect(state.effectPlanets[side], actionPlanet),
        },
      }));
    }, base + timing.primaryDelay + timing.primaryEffectClear);

    // Clear action glow.
    schedule(() => {
      updateAnimation((state) => ({
        ...state,
        actionPulse: isSelf
          ? { ...state.actionPulse, player: null }
          : { ...state.actionPulse, opponent: null },
      }));
    }, base + timing.primaryDelay + timing.primaryGlowClear);

    // Propagation steps for this side.
    let lastCombustClearLocal = 0;
    steps.forEach((step, stepIndex) => {
      const key = aspectKey(step.source, step.target);
      const delay = base + timing.propagationStart + stepIndex * timing.propagationStep;
      // A "Combusts" marker shares its source→target with the hit step that
      // caused it; the hit already lights the traveling line, so the marker only
      // fires the ripple — otherwise the same aspect pulses twice.
      const lightsLine = step.note !== "Combusts";

      if (lightsLine) {
        schedule(() => {
          updateAnimation((state) => ({
            ...state,
            activePropagationKeys: {
              ...state.activePropagationKeys,
              [side]: addToFlag(state.activePropagationKeys[side], key),
            },
          }));
        }, delay);
      }

      schedule(() => {
        // Each hop rings the target's degree in the ruler's mode; a combust
        // marker plays the combust sound, which carries that note cut short.
        if (step.note === "Combusts") playCombust(ruler, step.target);
        else playStrike(ruler, step.target);
        updateAnimation((state) => {
          const next = cloneAnimation(state);
          const targetState = isSelf ? next.selfState : next.otherState;
          if (step.note === "Combusts") {
            // The delta step already carried tension to its Resolve, which
            // *is* combustion (derived); this beat adds the flash, rings, shake and sound.
            next.combustingPlanets = {
              ...next.combustingPlanets,
              [side]: addToFlag(next.combustingPlanets[side], step.target),
            };
          } else {
            applyDelta(targetState, step.target, step.delta);
            // Bloom only on non-combust hits — a combusting planet gets the
            // ripple instead, not a heal/harm pulse.
            next.effectPlanets = {
              ...next.effectPlanets,
              [side]: addToEffect(next.effectPlanets[side], step.target, step.polarity),
            };
          }
          next.consumedProjections = {
            ...next.consumedProjections,
            [side]: addToFlag(next.consumedProjections[side], step.target),
          };
          return next;
        });
      }, delay + timing.propagationApplyOffset);

      if (lightsLine) {
        schedule(() => {
          updateAnimation((state) => ({
            ...state,
            activePropagationKeys: {
              ...state.activePropagationKeys,
              [side]: removeFromFlag(state.activePropagationKeys[side], key),
            },
            effectPlanets: {
              ...state.effectPlanets,
              [side]: removeFromEffect(state.effectPlanets[side], step.target),
            },
          }));
        }, delay + timing.propagationClearOffset);
      }

      if (step.note === "Combusts") {
        const rippleClearAt = delay + timing.propagationApplyOffset + timing.combustRippleDuration;
        lastCombustClearLocal = Math.max(lastCombustClearLocal, rippleClearAt);
        schedule(() => {
          updateAnimation((state) => ({
            ...state,
            combustingPlanets: {
              ...state.combustingPlanets,
              [side]: removeFromFlag(state.combustingPlanets[side], step.target),
            },
          }));
        }, rippleClearAt);
      }
    });

    // Final-phase action-planet combust (if any).
    const finalPropagationDelay = steps.length > 0
      ? base + timing.propagationStart + (steps.length - 1) * timing.propagationStep + timing.propagationApplyOffset
      : base + timing.primaryDelay;

    if (actionCombust) {
      schedule(() => {
        playCombust(ruler, actionPlanet);
        updateAnimation((state) => {
          const next = cloneAnimation(state);
          next.combustingPlanets = {
            ...next.combustingPlanets,
            [side]: addToFlag(next.combustingPlanets[side], actionPlanet),
          };
          return next;
        });
      }, finalPropagationDelay);

      const actionRippleClearAt = finalPropagationDelay + timing.combustRippleDuration;
      lastCombustClearLocal = Math.max(lastCombustClearLocal, actionRippleClearAt);
      schedule(() => {
        updateAnimation((state) => ({
          ...state,
          combustingPlanets: {
            ...state.combustingPlanets,
            [side]: removeFromFlag(state.combustingPlanets[side], actionPlanet),
          },
        }));
      }, actionRippleClearAt);
    }

    // A later aspect can cancel an earlier hit. Show the committed award once.
    if (!isSelf && entry.lightGain > 0) {
      schedule(() => updateAnimation((state) => ({
        ...state,
        runningLight: previousRun.light + entry.lightGain,
        lightAwarded: true,
      })), finalPropagationDelay);
    }

    const propagationEnd = steps.length > 0
      ? base + timing.propagationStart + (steps.length - 1) * timing.propagationStep + timing.propagationClearOffset
      : base + timing.primaryDelay + timing.primaryGlowClear;
    return Math.max(propagationEnd, lastCombustClearLocal);
  };

  // Sequential phases (MECHANICS §6): your chart resolves first — the
  // opponent's announced action landing on it — then the opponent's chart, your
  // action. Watching one chart at a time keeps the two readable and lets a
  // phase-1 combust visibly preempt your phase-2 action.

  // Phase 1: the opponent's action lands on your chart; the attacker is the
  // opponent's planet, on the other chart.
  const playerPhaseEnd = schedulePhase({
    base: 0,
    side: "self",
    actionPlanet: entry.playerPlanet,
    actionDelta: entry.playerDelta,
    actionCombust: entry.playerCombust ?? false,
    sign: selfSign,
    steps: playerSteps,
  });
  const otherBase = playerPhaseEnd + timing.interPhasePause;
  // Phase 2: your action lands on the opponent's chart; the attacker is your
  // planet, which lives on the self chart.
  const opponentPhaseEnd = schedulePhase({
    base: otherBase,
    side: "other",
    actionPlanet: entry.opponentPlanet,
    actionDelta: entry.opponentDelta,
    actionCombust: entry.opponentCombust ?? false,
    sign: otherSign,
    steps: opponentSteps,
  });

  schedule(() => setAnimation(null), opponentPhaseEnd + timing.endOffset);
}
