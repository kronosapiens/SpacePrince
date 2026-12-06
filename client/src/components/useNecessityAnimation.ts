import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { playCombust } from "@/audio/engine";
import { chartRuler, cloneSideState } from "@/game/chart";
import { isCombusted } from "@/game/combust";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { PLANETS } from "@/game/data";
import { timings } from "@/svg/timings";
import type { Chart, MapBoundary, NecessityEntry, PlanetName, SideState } from "@/game/types";

export interface NecessityAnimationPresentation {
  phase: "revival" | "reveal" | "settle";
  entries: NecessityEntry[];
  revived?: PlanetName[];
}

interface NecessityAnimationInput {
  id: string;
  chart: Chart;
  state: SideState;
  necessity?: NecessityEntry[];
  uncombusts?: MapBoundary["uncombusts"];
  enabled: boolean;
  /** A hold before the first beat, showing the state the beats start from. */
  delay?: number;
}

interface Playback {
  id: string;
  state: SideState;
  opening?: NecessityAnimationPresentation;
  /** Planets whose combust is playing. */
  combusting: ReadonlySet<PlanetName>;
}

const NONE: ReadonlySet<PlanetName> = new Set();

/** Presentation only: reconstruct the opening from committed results, never reroll it. */
export function useNecessityAnimation(input: NecessityAnimationInput): {
  active: boolean;
  state: SideState;
  opening: NecessityAnimationPresentation | undefined;
  combusting: ReadonlySet<PlanetName>;
} {
  const latest = useRef(input);
  latest.current = input;
  const [playback, setPlayback] = useState<Playback | null>(null);
  const timers = useRef<number[]>([]);
  const clearTimers = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  }, []);
  const [reducedMotion, setReducedMotion] = useState(() =>
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

  useEffect(() => {
    const media = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!media) return;
    const change = () => setReducedMotion(media.matches);
    change();
    media.addEventListener?.("change", change);
    return () => media.removeEventListener?.("change", change);
  }, []);

  useLayoutEffect(() => {
    const { id, chart, state, necessity = [], uncombusts = [], delay = 0 } = latest.current;
    const revived = PLANETS.filter((planet) => uncombusts.some((entry) => entry.planet === planet && entry.success));
    if (!input.enabled || reducedMotion || (!necessity.length && !revived.length)) {
      setPlayback(null);
      return;
    }
    const beforeNecessity = cloneSideState(state);
    for (const entry of necessity) beforeNecessity[entry.planet].tension -= entry.amount;
    const progress = cloneSideState(beforeNecessity);
    for (const planet of revived) progress[planet].tension = getEffectiveStatsFromPlacement(chart.planets[planet]).resolve;
    let elapsed = delay;
    if (delay) setPlayback({ id, state: cloneSideState(progress), combusting: NONE });
    const timing = timings().necessity;
    const at = (run: () => void, ms: number) => {
      if (ms === 0) run();
      else timers.current.push(window.setTimeout(run, ms));
    };
    const show = (opening: NecessityAnimationPresentation, combusting = NONE) => {
      const shown = cloneSideState(progress);
      at(() => setPlayback({ id, state: shown, opening, combusting }), elapsed);
    };
    for (const planet of revived) {
      show({ phase: "revival", entries: [], revived: [planet] });
      elapsed += timing.revival;
      progress[planet].tension = beforeNecessity[planet].tension;
    }
    if (necessity.length) {
      show({ phase: "reveal", entries: necessity });
      elapsed += timing.reveal;
      for (const entry of necessity) progress[entry.planet].tension = state[entry.planet].tension;
      // The amounts that land may combust planets; one combust sound covers them all.
      const combusted = necessity.map((entry) => entry.planet)
        .filter((planet) => isCombusted(chart.planets[planet], state[planet]));
      show({ phase: "settle", entries: necessity }, new Set(combusted));
      if (combusted.length) at(() => playCombust(chartRuler(chart), combusted[0]!), elapsed);
      elapsed += Math.max(timing.settle, combusted.length ? timings().turn.combustRippleDuration : 0);
    }
    timers.current.push(window.setTimeout(() => {
      clearTimers();
      setPlayback(null);
    }, elapsed));
    return clearTimers;
  }, [input.id, input.enabled, reducedMotion, clearTimers]);

  const current = input.enabled && !reducedMotion && playback?.id === input.id ? playback : null;
  return {
    active: current !== null,
    state: current?.state ?? input.state,
    opening: current?.opening,
    combusting: current?.combusting ?? NONE,
  };
}
