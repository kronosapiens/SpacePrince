import { useSyncExternalStore } from "react";
import { HOUSE_VESICA } from "@/svg/map-style";

/**
 * Live overrides for the knobs that can only be judged in motion — radii that
 * are read against each other, breath swings that are read against the clock.
 * The DevConsole drives these at runtime so a value gets picked by looking
 * rather than by arithmetic; whatever a session settles on is then written back
 * into the token files by hand.
 *
 * The committed tokens are the defaults, so this is an override layer and never
 * a second source of truth. Nothing outside the dev console calls `setTuning`.
 *
 * A knob earns its place by being unsettled. The concentric radii (disc 24, arc
 * 30, ring 36), the stroke widths, the symbol ratio, the arc's opacities, the
 * halo radii, the diff's glow and stroke, the invite glow's floor and swing,
 * the ring swing and the title glow have all come off this list as their values
 * stopped moving — their consumers read the tokens directly now, which is also
 * how you can tell at the call site that a number is decided. Put one back the
 * moment it is in question again; that costs a field, a default and a row.
 *
 * What is left is the breath period, which may still speed up, the brightness
 * of the dimmed half of the screen, the house screen's block inset, how far
 * below the wheels Light and its button row sit, the vesica on the house coin,
 * and five multipliers on the pacing durations in `timings.ts`.
 *
 * CSS knobs use the stylesheet values as defaults and the console overrides
 * them as inline custom properties on :root (see `CSS_KNOBS`).
 */
export interface ChartTuning {
  /** Every soft light on the surface at once — the colour-field blooms, both
   *  planet halos, the drop-shadows under the interaction ring and the arc's
   *  diff, and the screen's active-planet tint. Off puts the whole UI on pure
   *  void, which is the only way to see what the line work is doing on its own.
   *  Scaffolding. */
  showGlow: boolean;
  showHouseHighlight: boolean;
  /** Keeps the instruction line up on every map of a run, not only the first.
   *  Scaffolding. */
  instructionOnEveryMap: boolean;
  /** The chorus before every encounter. Read as an encounter mounts. Off by
   *  default in production builds. Scaffolding. */
  showChorus: boolean;
  /** Multiplies every duration in `timings.ts`; 2 is twice as long. */
  durationScale: number;
  /** Multiplies a turn's playback, on top of `durationScale`. */
  turnDurationScale: number;
  /** Multiplies the Necessity opening, on top of `durationScale`. */
  necessityDurationScale: number;
  /** Multiplies the crossing to the next map, on top of `durationScale`. */
  crossingDurationScale: number;
  /** Multiplies the run's star arriving when a run ends, on top of `durationScale`. */
  runEndDurationScale: number;
  /** The vesica on the house coin (`HOUSE_VESICA`). */
  houseVesicaCircleCount: number;
  houseVesicaOffset: number;
  houseVesicaStroke: number;
}

/** The keys the slider list can drive — every knob whose value is a number. */
type NumericKey = {
  [K in keyof ChartTuning]: ChartTuning[K] extends number ? K : never;
}[keyof ChartTuning];

export const TUNING_DEFAULTS: ChartTuning = {
  showGlow: true,
  showHouseHighlight: true,
  instructionOnEveryMap: false,
  showChorus: import.meta.env.DEV,
  durationScale: 1,
  turnDurationScale: 1,
  necessityDurationScale: 1,
  crossingDurationScale: 1,
  runEndDurationScale: 1,
  houseVesicaCircleCount: HOUSE_VESICA.circleCount,
  houseVesicaOffset: HOUSE_VESICA.offset,
  houseVesicaStroke: HOUSE_VESICA.stroke,
};

/** Slider ranges for the console. Bounds are generous rather than safe — the
 *  point is to find out where a value stops working, which means being able to
 *  push it past that. */
export const TUNING_KNOBS: ReadonlyArray<{
  key: NumericKey;
  label: string;
  min: number;
  max: number;
  step: number;
}> = [
  { key: "durationScale", label: "All durations ×", min: 0.25, max: 3, step: 0.05 },
  { key: "turnDurationScale", label: "Turn durations ×", min: 0.25, max: 3, step: 0.05 },
  { key: "necessityDurationScale", label: "Necessity durations ×", min: 0.25, max: 3, step: 0.05 },
  { key: "crossingDurationScale", label: "Crossing durations ×", min: 0.25, max: 3, step: 0.05 },
  { key: "runEndDurationScale", label: "Run's end durations ×", min: 0.25, max: 3, step: 0.05 },
  { key: "houseVesicaCircleCount", label: "House coin circles", min: 0, max: 12, step: 1 },
  { key: "houseVesicaOffset", label: "House coin circle offset", min: 0, max: 12, step: 0.5 },
  { key: "houseVesicaStroke", label: "House coin circle stroke", min: 0.2, max: 1.5, step: 0.1 },
];

/** The CSS custom properties the console can override. `suffix` is
 *  what CSS needs appended to the raw number (a duration needs its unit). */
export const CSS_KNOBS: ReadonlyArray<{
  prop: string;
  label: string;
  min: number;
  max: number;
  step: number;
  suffix: string;
}> = [
  { prop: "--breath-period", label: "Breath period", min: 0.5, max: 4, step: 0.1, suffix: "s" },
  { prop: "--dim-brightness", label: "Dimmed half brightness", min: 0.2, max: 1, step: 0.05, suffix: "" },
  { prop: "--narrative-inset", label: "House block inset", min: 0, max: 72, step: 4, suffix: "px" },
  { prop: "--light-stack-offset", label: "Light below the wheels", min: -40, max: 120, step: 1, suffix: "px" },
];

/** The current CSS value, including any console override. */
export function readCssKnob(prop: string): number {
  const declared = getComputedStyle(document.documentElement).getPropertyValue(prop);
  return Number.parseFloat(declared);
}

export function setCssKnob(prop: string, value: number, suffix: string): void {
  document.documentElement.style.setProperty(prop, `${value}${suffix}`);
}

/** Drop every inline override so the stylesheet's own values take back over. */
export function resetCssKnobs(): void {
  for (const knob of CSS_KNOBS) {
    document.documentElement.style.removeProperty(knob.prop);
  }
}

let current: ChartTuning = TUNING_DEFAULTS;
const listeners = new Set<() => void>();

export function getTuning(): ChartTuning {
  return current;
}

export function setTuning(patch: Partial<ChartTuning>): void {
  current = { ...current, ...patch };
  for (const listener of listeners) listener();
}

export function resetTuning(): void {
  current = TUNING_DEFAULTS;
  for (const listener of listeners) listener();
}

export function subscribeTuning(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useTuning(): ChartTuning {
  return useSyncExternalStore(subscribeTuning, getTuning, getTuning);
}
