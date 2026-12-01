import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { playCombust, playNecessityNote } from "@/audio/engine";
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
  const cancelNote = useRef<(() => void) | null>(null);
  const clearTimers = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
    cancelNote.current?.();
    cancelNote.current = null;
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
    const ordered = PLANETS.flatMap((planet) => necessity.filter((entry) => entry.planet === planet));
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
    const ripple = timings().turn.combustRippleDuration;
    const noteDuration = (timing.reveal + timing.settle) / 1000;
    const ruler = chartRuler(chart);
    const at = (run: () => void, ms: number) => {
      if (ms === 0) run();
      else timers.current.push(window.setTimeout(run, ms));
    };
    const setCombusting = (planet: PlanetName, on: boolean) => setPlayback((current) => {
      if (current?.id !== id) return current;
      const combusting = new Set(current.combusting);
      if (on) combusting.add(planet);
      else combusting.delete(planet);
      return { ...current, combusting };
    });
    const show = (opening: NecessityAnimationPresentation) => {
      const shown = cloneSideState(progress);
      at(() => {
        if (opening.phase === "reveal") {
          cancelNote.current?.();
          cancelNote.current = playNecessityNote(ruler, opening.entries[0]!.planet, noteDuration);
        }
        setPlayback((current) => ({
          id, state: shown, opening, combusting: current?.id === id ? current.combusting : NONE,
        }));
      }, elapsed);
    };
    let end = 0;
    for (const planet of revived) {
      show({ phase: "revival", entries: [], revived: [planet] });
      elapsed += timing.revival;
      progress[planet].tension = beforeNecessity[planet].tension;
    }
    for (const entry of ordered) {
      const opening = { entries: [entry] };
      show({ ...opening, phase: "reveal" });
      elapsed += timing.reveal;
      progress[entry.planet].tension = state[entry.planet].tension;
      show({ ...opening, phase: "settle" });
      // The amount that lands may be the one that combusts the planet.
      if (isCombusted(chart.planets[entry.planet], state[entry.planet])) {
        const { planet } = entry;
        at(() => {
          playCombust(ruler, planet);
          setCombusting(planet, true);
        }, elapsed);
        at(() => setCombusting(planet, false), elapsed + ripple);
        end = elapsed + ripple;
        elapsed += timing.combust;
      }
      elapsed += timing.settle;
    }
    timers.current.push(window.setTimeout(() => {
      clearTimers();
      setPlayback(null);
    }, Math.max(elapsed, end)));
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
