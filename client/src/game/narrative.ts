import { HOUSE_OPTIONS, HOUSES, LEAVE } from "@/data/houses";
import type { SceneText } from "@/data/narrative/shared";
import { cloneSideState, houseSign, runChart } from "./chart";
import { isCombusted, newlyCombusted, remainingResolve, uncombust } from "./combust";
import { FORTUNE_BONUS } from "./fortune";
import { getEffectiveStatsFromPlacement } from "./relational";
import { unlockedPlanets } from "./unlocks";
import type { Dignity, PlanetName, PlanetPlacement, PlanetStats, Prince, Run, SignName } from "./types";

export type Selection = { chosen?: PlanetName; partner?: PlanetName };

/** One planet's part in a gallery exchange. Health is spent now, while the
 *  signed stat changes last for the run. */
export interface Exchange {
  health: number | "all";
  resolve?: number;
  testimony?: number;
  affliction?: number;
  lowest?: number;
  requires?: "student" | "leader" | "leastHealth";
  dark?: boolean;
}

/** One change to a planet. A planet's effects apply in order, each against the
 *  Health the earlier ones left. */
export type Outcome =
  | { kind: "tension"; delta: number }
  /** A stat changed for the rest of the run (`Run.gains`).
   *  A negative amount is a stat given up, which stops at `STAT_STOP`. */
  | { kind: "gain"; stat: keyof PlanetStats; amount: number }
  /** A planet at zero returns at half Health. */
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
  exchange?: { chosen: Exchange; partner?: Exchange };
  /** The house's joy option: offered once its joy planet is unlocked, and
   *  taken only while that planet is at full Health. */
  joy?: boolean;
}

export interface NarrativeScenario extends SceneText {
  scenarioId: string;
  house: number;
  /** The house's sign the scene is written for. */
  sign: SignName;
  /** Gallery scenes can try new terms without changing a live house. */
  options?: Option[];
}

/** A stat given up stops here. */
export const STAT_STOP = 12;
export const JOY_FORTUNE = 12;

export type Occupant = Pick<PlanetPlacement, "planet" | "dignity">;

export const DIGNITY_COST: Record<Dignity, number> = {
  Exaltation: -24, Domicile: -12, Neutral: 0, Detriment: 12, Fall: 24,
};

/** Only exchanges pass occupants. Live options already include the house-wide adjustment. */
export function houseHealthCost(amount: number, payer?: PlanetPlacement, occupants?: readonly Occupant[]): number {
  if (amount <= 0 || !payer) return amount;
  const occupant = occupants?.find((p) => p.planet === payer.planet);
  const adjustment = occupant ? DIGNITY_COST[occupant.dignity] : 0;
  const discount = payer.fortunate === "narrative" ? FORTUNE_BONUS : 0;
  return Math.max(0, amount + adjustment - discount);
}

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

/** The joy planet is at full Health: unlocked and carrying no tension, so lit. */
export const joyPresent = (ctx: NarrativeContext): boolean =>
  !!ctx.joyPlanet && ctx.unlocked.includes(ctx.joyPlanet) && ctx.perPlanetState[ctx.joyPlanet].tension === 0;

/** Check eligibility before applying any effects.
 *  Purchased healing works from zero Health. */
function canTake(ctx: NarrativeContext, effects: Outcome[], p: PlanetName): boolean {
  if (!ctx.unlocked.includes(p)) return false;
  const dark = combusted(ctx, p);
  const tension = ctx.perPlanetState[p].tension;
  const stats = getEffectiveStatsFromPlacement(ctx.placements[p]);
  return effects.every((e) =>
    e.kind === "uncombust" ? dark
    : e.kind === "restore" ? !dark && tension > 0
    : e.kind === "return" ? dark || tension > 0
    : e.kind === "tension" ? (e.delta < 0 ? tension > 0 : !dark)
    : (!dark || e.amount < 0) && stats[e.stat] + e.amount >= STAT_STOP);
}

export type OptionPreview =
  | { ok: false }
  | { ok: true; success: Run };

export const TRAINING_STATS = ["resolve", "testimony", "affliction"] as const;

/** Pilgrimage breaks ties in the order of the three offers at Self. */
export function lowestStat(ctx: NarrativeContext, planet: PlanetName) {
  const stats = getEffectiveStatsFromPlacement(ctx.placements[planet]);
  return TRAINING_STATS.reduce((lowest, key) => stats[key] < stats[lowest] ? key : lowest);
}

function meetsRequirement(ctx: NarrativeContext, terms: Exchange, planet: PlanetName, chosen: PlanetName): boolean {
  if (!terms.requires) return true;
  if (combusted(ctx, planet)) return false;
  if (terms.requires === "leastHealth") {
    const health = (p: PlanetName) => remainingResolve(ctx.placements[p], ctx.perPlanetState[p]);
    const current = health(planet);
    return !ctx.unlocked.some((p) => {
      const other = health(p);
      return other > 0 && other < current;
    });
  }
  const stat = TRAINING_STATS.find((key) => terms[key])!;
  const value = (p: PlanetName) => getEffectiveStatsFromPlacement(ctx.placements[p])[stat];
  const current = value(planet);
  return terms.requires === "student" ? value(chosen) > current : !ctx.unlocked.some((p) => value(p) > current);
}

function previewExchange(
  run: Run, ctx: NarrativeContext, exchange: NonNullable<Option["exchange"]>, selection: Selection, cost: number,
): OptionPreview {
  const { chosen, partner } = selection;
  if (!chosen || chosen === partner || !!partner !== !!exchange.partner) return { ok: false };
  const state = { ...run.state };
  const gains = { ...run.gains };
  const joy = joyPresent(ctx);
  for (const role of ["chosen", "partner"] as const) {
    const planet = selection[role];
    const terms = exchange[role];
    if (!planet || !terms) continue;
    if (!ctx.unlocked.includes(planet) || !meetsRequirement(ctx, terms, planet, chosen)) return { ok: false };
    const changes = terms.lowest ? { [lowestStat(ctx, planet)]: terms.lowest } : terms;
    const { resolve = 0, testimony = 0, affliction = 0 } = changes;
    const stats = getEffectiveStatsFromPlacement(ctx.placements[planet]);
    const current = stats.resolve - state[planet].tension;
    if ((terms.dark && current > 0) || stats.affliction + affliction < STAT_STOP) return { ok: false };
    const health = terms.health === "all" ? current : houseHealthCost(terms.health, ctx.placements[planet], ctx.occupants);
    if (terms.health === "all") {
      if (current <= 0 || !ctx.unlocked.some((p) => p !== planet && !combusted(ctx, p))) return { ok: false };
    } else if (terms.health > 0 && current <= health) return { ok: false };
    const before = gains[planet];
    const after = {
      ...before, resolve: before.resolve + resolve,
      testimony: before.testimony + testimony, affliction: before.affliction + affliction,
    };
    if (after.resolve > 144 || after.testimony > 24 || after.affliction > 24) return { ok: false };
    if (joy && TRAINING_STATS.some((key) => after[key] > before[key])) after.luck += JOY_FORTUNE;
    gains[planet] = after;
    // Added capacity starts empty. Paying Health increases the deficit further.
    state[planet] = { ...state[planet], tension: state[planet].tension + resolve + health };
  }
  return { ok: true, success: { ...run, state, gains, light: run.light - cost } };
}

/** Atomic: an unpaid cost or an ineligible chosen planet discards every
 *  effect. An option for each planet leaves out those that cannot take it,
 *  and is refused when none can. A joy option is refused unless its planet
 *  is at full Health. */
export function previewOption(run: Run, ctx: NarrativeContext, option: Option, selection: Selection = {}): OptionPreview {
  const cost = option.cost ?? 0;
  if (run.light < cost || (option.joy && !joyPresent(ctx))) return { ok: false };
  if (option.exchange) return previewExchange(run, ctx, option.exchange, selection, cost);
  let planets: PlanetName[] = [];
  if (option.target === "chosen") {
    if (!selection.chosen || !canTake(ctx, option.effects, selection.chosen)) return { ok: false };
    planets = [selection.chosen];
  } else if (option.target === "each") {
    planets = ctx.unlocked.filter((p) => canTake(ctx, option.effects, p));
    if (!planets.length) return { ok: false };
  }
  const state = cloneSideState(run.state);
  const gains = { ...run.gains };
  for (const p of planets) {
    const dark = combusted(ctx, p);
    for (const effect of option.effects) {
      const placement = { ...ctx.placements[p], gains: gains[p] };
      const ps = state[p];
      if (effect.kind === "gain") gains[p] = { ...gains[p], [effect.stat]: gains[p][effect.stat] + effect.amount };
      else if (effect.kind === "tension") {
        const delta = houseHealthCost(effect.delta, placement);
        ps.tension = Math.max(0, Math.min(getEffectiveStatsFromPlacement(placement).resolve, ps.tension + delta));
      } else if (effect.kind === "uncombust" || (effect.kind === "return" && dark)) uncombust(placement, ps);
      else ps.tension = 0;
    }
  }
  return { ok: true, success: { ...run, state, gains, light: run.light - cost } };
}

/** Eligibility uses the same resolver as commit. */
export function availableSelections(run: Run, ctx: NarrativeContext, option: Option): Selection[] {
  const selections: Selection[] = option.exchange?.partner
    ? ctx.unlocked.flatMap((chosen) => ctx.unlocked.map((partner) => ({ chosen, partner })))
    : option.target === "chosen" ? ctx.unlocked.map((chosen) => ({ chosen })) : [{}];
  return selections.filter((s) => previewOption(run, ctx, option, s).ok);
}

export const DIGNITY_STEP: Record<Dignity, number> = { Domicile: 1, Exaltation: 1, Neutral: 0, Detriment: -1, Fall: -1 };

/** The occupants' net dignity, as one step: 1 favourable, -1 unfavourable, 0 neither. */
export function occupantLean(occupants: readonly Occupant[]): number {
  return Math.sign(occupants.reduce((sum, o) => sum + DIGNITY_STEP[o.dignity], 0));
}

/** The occupants' net dignity moves an option's cost by one step: a Light
 *  cost by 24, else tension taken by 12, stopping at zero. A stat given up
 *  never moves, and neutral occupants leave terms unchanged. */
export function withOccupants(option: Option, occupants: readonly Occupant[]): Option {
  if (option.exchange) return option;
  const lean = occupantLean(occupants);
  if (!lean) return option;
  if (option.cost) return { ...option, cost: Math.max(0, option.cost - lean * 24) };
  return { ...option, effects: option.effects.map((e) =>
    e.kind === "tension" && e.delta > 0 ? { ...e, delta: Math.max(0, e.delta - lean * 12) } : e) };
}

/** The choices a scene offers this chart on the house's terms, with the
 *  selections that can carry each. The screen, the resolver and the evaluator
 *  all read options here. A joy option is offered once its planet is
 *  unlocked. A house where nothing can be taken adds a leave in place of its
 *  joy option, so no house is ever left without a choice. */
export function visibleOptions(run: Run, ctx: NarrativeContext, scenario: NarrativeScenario): { option: Option; selections: Selection[] }[] {
  const joyUnlocked = !!ctx.joyPlanet && ctx.unlocked.includes(ctx.joyPlanet);
  const offered = (scenario.options ?? HOUSE_OPTIONS[scenario.house - 1]!)
    .filter((o) => !o.joy || joyUnlocked)
    .map((o) => withOccupants(o, ctx.occupants))
    .map((option) => ({ option, selections: availableSelections(run, ctx, option) }));
  if (offered.some(({ selections }) => selections.length)) return offered;
  // A specific override, not a rule about joy options: only here, where the
  // added leave would make a fourth row in House I, is the joy option left out.
  // Everywhere else a joy option that cannot be taken stays on screen, disabled.
  return [...offered.filter(({ option }) => !option.joy), { option: LEAVE, selections: [{}] }];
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
  const combusts = newlyCombusted(runChart(prince.chart, next), run.state, next.state, ctx.placements);
  return {
    ...next,
    encounter: { ...encounter, resolved: true, joy: option.exchange ? joyPresent(ctx) : option.joy },
    map: {
      ...run.map,
      outcomes: {
        ...run.map.outcomes,
        [nodeId]: { nodeId, kind: "narrative", summary: `${house.name} · ${optionId}`, lightDelta: next.light - run.light, combusts },
      },
    },
  };
}
