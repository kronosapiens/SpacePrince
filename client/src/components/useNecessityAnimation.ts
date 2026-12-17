import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { playCombust } from "@/audio/engine";
import { chartRuler, cloneSideState } from "@/game/chart";
import { isCombusted } from "@/game/combust";
import { timings } from "@/svg/timings";
import type { Chart, NecessityEntry, PlanetName, SideState } from "@/game/types";

export interface NecessityAnimationPresentation {
  phase: "reveal" | "settle";
  entries: NecessityEntry[];
}

interface NecessityAnimationInput {
  id: string;
  chart: Chart;
  state: SideState;
  necessity?: NecessityEntry[];
  enabled: boolean;
}

interface Playback {
  id: string;
  state: SideState;
  opening: NecessityAnimationPresentation;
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
    const { id, chart, state, necessity } = latest.current;
    if (!input.enabled || reducedMotion || !necessity?.length) {
      setPlayback(null);
      return;
    }
    const beforeNecessity = cloneSideState(state);
    for (const entry of necessity) beforeNecessity[entry.planet].tension -= entry.amount;
    setPlayback({ id, state: beforeNecessity, opening: { phase: "reveal", entries: necessity }, combusting: NONE });

    // All amounts land together, with one sound for the planets that go dark.
    const { necessity: timing, turn } = timings();
    const combusted = necessity.map((entry) => entry.planet)
      .filter((planet) => isCombusted(chart.planets[planet], state[planet]));
    const settle = window.setTimeout(() => {
      setPlayback({ id, state, opening: { phase: "settle", entries: necessity }, combusting: new Set(combusted) });
      if (combusted.length) playCombust(chartRuler(chart), combusted[0]!);
    }, timing.reveal);
    const hold = Math.max(timing.settle, combusted.length ? turn.combustRippleDuration : 0);
    const finish = window.setTimeout(() => setPlayback(null), timing.reveal + hold);
    return () => {
      window.clearTimeout(settle);
      window.clearTimeout(finish);
    };
  }, [input.id, input.enabled, reducedMotion]);

  const current = input.enabled && !reducedMotion && playback?.id === input.id ? playback : null;
  return {
    active: current !== null,
    state: current?.state ?? input.state,
    opening: current?.opening,
    combusting: current?.combusting ?? NONE,
  };
}
