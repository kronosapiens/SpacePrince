import { HOUSE_OPTIONS, HOUSES, LEAVE } from "@/data/houses";
import type { SceneText } from "@/data/narrative/shared";
import { cloneSideState, houseSign, runChart } from "./chart";
import { isCombusted, newlyCombusted, uncombust } from "./combust";
import { getEffectiveStatsFromPlacement } from "./relational";
import { unlockedPlanets } from "./unlocks";
import type { Dignity, PlanetName, PlanetPlacement, PlanetStats, Prince, Run, SignName } from "./types";

export type Selection = { chosen?: PlanetName };
/** One change to a planet. A planet's effects apply in order, each against the
 *  Composure the earlier ones left. */
export type Outcome =
  | { kind: "tension"; delta: number }
  /** A stat changed for the rest of the run (`Run.gains`), in raw stat units.
   *  A negative amount is a stat given up, which stops at `STAT_STOP`. */
  | { kind: "gain"; stat: keyof PlanetStats; amount: number }
  /** A combusted planet returns at half its Composure. */
  | { kind: "uncombust" }
  /** A lit planet carrying tension is restored in full. */
  | { kind: "restore" }
  /** Whichever of the two the planet needs. */
  | { kind: "return" };

export interface Option {
  id: string;
  /** Who takes the effects: one planet the player chooses, or each planet that
   *  can. Without a target the option touches no planet. */
  target?: "chosen" | "each";
  /** Light expended. */
  cost?: number;
  effects: Outcome[];
  /** Offered only while the house's joy planet is present. */
  joy?: boolean;
}

export interface NarrativeScenario extends SceneText {
  scenarioId: string;
  house: number;
  /** The house's sign the scene is written for. */
  sign: SignName;
}

/** A stat given up stops here, in raw units (Fortune's 12 shows as 6). */
export const STAT_STOP = 12;

export type Occupant = Pick<PlanetPlacement, "planet" | "dignity">;

export interface NarrativeContext {
  joyPlanet: PlanetName | null;
  unlocked: PlanetName[];
  perPlanetState: Run["state"];
  /** The run's chart (`runChart`), so every stat includes the run's gains. */
  placements: Prince["chart"]["planets"];
  /** Unlocked planets whose natal sign is the house's sign, lit or not. */
  occupants: Occupant[];
}

/** The house and the run chart determine the joy, the occupants, and who can take an option. */
export function narrativeContext(prince: Prince, run: Run, house: number, devUnlockAll = false): NarrativeContext {
  const { joy } = HOUSES[house - 1]!;
  const unlocked = unlockedPlanets(prince.numRelationalEncounters, devUnlockAll);
  const placements = runChart(prince.chart, run).planets;
  const sign = houseSign(prince.chart, house);
  return {
    joyPlanet: joy, unlocked, placements, perPlanetState: run.state,
    occupants: unlocked.map((p) => placements[p]).filter((p) => p.sign === sign),
  };
}

const combusted = (ctx: NarrativeContext, p: PlanetName) =>
  isCombusted(ctx.placements[p], ctx.perPlanetState[p]);

export const joyPresent = (ctx: NarrativeContext): boolean =>
  !!ctx.joyPlanet && ctx.unlocked.includes(ctx.joyPlanet) &&
  !combusted(ctx, ctx.joyPlanet) && ctx.perPlanetState[ctx.joyPlanet].tension < 96;

/** Why an option or a planet is refused. The screen words it (`copy/narrative.ts`). */
export type Refusal =
  | { kind: "light"; cost: number; light: number }
  | { kind: "stop"; planet: PlanetName; stat: keyof PlanetStats }
  | { kind: "planet" };
export type StopRefusal = Extract<Refusal, { kind: "stop" }>;

/** Whether a planet can take these effects, judged on the state before the
 *  choice. A combusted planet can only come back; restoring needs tension to
 *  remove; a stat given up must stay at or above the stop. */
function planetRefusal(ctx: NarrativeContext, effects: Outcome[], p: PlanetName): Refusal | null {
  if (!ctx.unlocked.includes(p)) return { kind: "planet" };
  const dark = combusted(ctx, p);
  const tension = ctx.perPlanetState[p].tension;
  const fits = effects.every((e) =>
    e.kind === "uncombust" ? dark
    : e.kind === "restore" ? !dark && tension > 0
    : e.kind === "return" ? dark || tension > 0
    : e.kind === "tension" ? !dark && (e.delta > 0 || tension > 0)
    : !dark || e.amount < 0);
  if (!fits) return { kind: "planet" };
  const stats = getEffectiveStatsFromPlacement(ctx.placements[p]);
  const stop = effects.find((e) => e.kind === "gain" && stats[e.stat] + e.amount < STAT_STOP);
  return stop?.kind === "gain" ? { kind: "stop", planet: p, stat: stop.stat } : null;
}

/** The planets an option would otherwise reach that the stop holds out. */
export function stoppedPlanets(ctx: NarrativeContext, option: Option): StopRefusal[] {
  if (!option.target) return [];
  return ctx.unlocked.flatMap((p) => {
    const refusal = planetRefusal(ctx, option.effects, p);
    return refusal?.kind === "stop" ? [refusal] : [];
  });
}

export type OptionPreview =
  | { ok: false; refusal: Refusal }
  | { ok: true; success: Run };

/** Atomic: an unpaid cost or an ineligible chosen planet discards every
 *  effect. An option for each planet leaves out those that cannot take it,
 *  and is refused when none can. */
export function previewOption(run: Run, ctx: NarrativeContext, option: Option, selection: Selection = {}): OptionPreview {
  const cost = option.cost ?? 0;
  if (run.light < cost) return { ok: false, refusal: { kind: "light", cost, light: run.light } };
  let planets: PlanetName[] = [];
  if (option.target === "chosen") {
    const refusal = selection.chosen ? planetRefusal(ctx, option.effects, selection.chosen) : { kind: "planet" as const };
    if (refusal) return { ok: false, refusal };
    planets = [selection.chosen!];
  } else if (option.target === "each") {
    planets = ctx.unlocked.filter((p) => !planetRefusal(ctx, option.effects, p));
    if (!planets.length) return { ok: false, refusal: { kind: "planet" } };
  }
  const state = cloneSideState(run.state);
  const gains = { ...run.gains };
  for (const p of planets) {
    const dark = combusted(ctx, p);
    for (const effect of option.effects) {
      const placement = { ...ctx.placements[p], gains: gains[p] };
      const ps = state[p];
      if (effect.kind === "gain") gains[p] = { ...gains[p], [effect.stat]: gains[p][effect.stat] + effect.amount };
      else if (effect.kind === "tension") ps.tension = Math.max(0, Math.min(getEffectiveStatsFromPlacement(placement).resolve, ps.tension + effect.delta));
      else if (effect.kind === "uncombust" || (effect.kind === "return" && dark)) uncombust(placement, ps);
      else ps.tension = 0;
    }
  }
  return { ok: true, success: { ...run, state, gains, light: run.light - cost } };
}

/** Eligibility uses the same resolver as commit. */
export function availableSelections(run: Run, ctx: NarrativeContext, option: Option): Selection[] {
  const selections: Selection[] = option.target === "chosen" ? ctx.unlocked.map((chosen) => ({ chosen })) : [{}];
  return selections.filter((s) => previewOption(run, ctx, option, s).ok);
}

const DIGNITY_STEP: Record<Dignity, number> = { Domicile: 1, Exaltation: 1, Neutral: 0, Detriment: -1, Fall: -1 };

/** The occupants' net dignity, as one step: 1 favourable, -1 unfavourable, 0 neither. */
export function occupantLean(occupants: readonly Occupant[]): number {
  return Math.sign(occupants.reduce((sum, o) => sum + DIGNITY_STEP[o.dignity], 0));
}

/** The occupants' net dignity moves an option's cost by one step: a Light
 *  cost by 24, else tension taken by 12, stopping at zero. A stat given up
 *  never moves, and neutral occupants leave terms unchanged. */
export function withOccupants(option: Option, occupants: readonly Occupant[]): Option {
  const lean = occupantLean(occupants);
  if (!lean) return option;
  if (option.cost) return { ...option, cost: Math.max(0, option.cost - lean * 24) };
  return { ...option, effects: option.effects.map((e) =>
    e.kind === "tension" && e.delta > 0 ? { ...e, delta: Math.max(0, e.delta - lean * 12) } : e) };
}

/** The choices a scene offers this chart on the house's terms, with the
 *  selections that can carry each. The screen, the resolver and the evaluator
 *  all read options here. A house where nothing can be taken adds a leave, so
 *  no house is ever left without a choice. */
export function visibleOptions(run: Run, ctx: NarrativeContext, scenario: NarrativeScenario): { option: Option; selections: Selection[] }[] {
  const offered = HOUSE_OPTIONS[scenario.house - 1]!
    .filter((o) => !o.joy || joyPresent(ctx))
    .map((o) => withOccupants(o, ctx.occupants))
    .map((option) => ({ option, selections: availableSelections(run, ctx, option) }));
  if (!offered.some(({ selections }) => selections.length)) offered.push({ option: LEAVE, selections: [{}] });
  return offered;
}

/** Validate the live encounter and the offered choice before applying it. */
export function resolveNarrative(
  run: Run, prince: Prince, scenario: NarrativeScenario, optionId: string,
  selection: Selection, devUnlockAll = false,
): Run | null {
  const encounter = run.encounter;
  if (encounter?.kind !== "narrative" || encounter.resolved || encounter.scenarioId !== scenario.scenarioId || encounter.house !== scenario.house) return null;
  const ctx = narrativeContext(prince, run, encounter.house, devUnlockAll);
  const option = visibleOptions(run, ctx, scenario).find(({ option }) => option.id === optionId)?.option;
  if (!option) return null;
  const preview = previewOption(run, ctx, option, selection);
  if (!preview.ok) return null;
  const next = preview.success;
  const nodeId = run.map.currentNodeId;
  const house = HOUSES[encounter.house - 1]!;
  return {
    ...next,
    encounter: { ...encounter, resolved: true },
    map: {
      ...run.map,
      outcomes: {
        ...run.map.outcomes,
        [nodeId]: { nodeId, kind: "narrative", summary: `${house.name} · ${optionId}`, lightDelta: next.light - run.light, combusts: newlyCombusted(runChart(prince.chart, next), run.state, next.state) },
      },
    },
  };
}
