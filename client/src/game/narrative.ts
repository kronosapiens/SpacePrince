import { HOUSE_OPTIONS, HOUSES } from "@/data/houses";
import type { SceneText } from "@/data/narrative/shared";
import { houseSign, runChart } from "./chart";
import { isCombusted, newlyCombusted, remainingResolve } from "./combust";
import { FORTUNE_BONUS } from "./fortune";
import { getEffectiveStatsFromPlacement } from "./relational";
import { unlockedPlanets } from "./unlocks";
import type { Dignity, PlanetName, PlanetPlacement, Prince, Run, SignName } from "./types";

export type Selection = { chosen?: PlanetName; partner?: PlanetName };

/** One planet's part in a house exchange. Health is spent now, while the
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

export interface Option {
  id: string;
  /** Light expended. */
  cost?: number;
  /** Leave is the only response without an exchange. */
  exchange?: { chosen: Exchange; partner?: Exchange };
}

export interface NarrativeScenario extends SceneText {
  scenarioId: string;
  house: number;
  /** The house's sign the scene is written for. */
  sign: SignName;
}

/** A stat given up stops here. */
export const STAT_STOP = 12;
export const JOY_FORTUNE = 12;

export type Occupant = Pick<PlanetPlacement, "planet" | "dignity">;

export const DIGNITY_COST: Record<Dignity, number> = {
  Exaltation: -24, Domicile: -12, Neutral: 0, Detriment: 12, Fall: 24,
};

/** Fortune and dignity adjust only the payer's own fixed Health cost. */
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

/** Validate and apply an exchange atomically, both for previews and at commit. */
export function previewOption(run: Run, ctx: NarrativeContext, option: Option, selection: Selection = {}): OptionPreview {
  const { cost = 0, exchange } = option;
  if (run.light < cost) return { ok: false };
  if (!exchange) return { ok: true, success: run };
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

/** Eligibility uses the same resolver as commit. */
function availableSelections(run: Run, ctx: NarrativeContext, option: Option): Selection[] {
  const selections: Selection[] = option.exchange?.partner
    ? ctx.unlocked.flatMap((chosen) => ctx.unlocked.map((partner) => ({ chosen, partner })))
    : option.exchange ? ctx.unlocked.map((chosen) => ({ chosen })) : [{}];
  return selections.filter((s) => previewOption(run, ctx, option, s).ok);
}

/** Keep the whole menu visible. Empty selections disable an unaffordable exchange. */
export function visibleOptions(run: Run, ctx: NarrativeContext, scenario: NarrativeScenario) {
  return HOUSE_OPTIONS[scenario.house - 1]!.map((option) => ({ option, selections: availableSelections(run, ctx, option) }));
}

/** Validate the live encounter and the offered choice before applying it. */
export function resolveNarrative(
  run: Run, prince: Prince, scenario: NarrativeScenario, optionId: string,
  selection: Selection, devUnlockAll = false,
): Run | null {
  const encounter = run.encounter;
  if (encounter?.kind !== "narrative" || encounter.resolved || encounter.scenarioId !== scenario.scenarioId || encounter.house !== scenario.house) return null;
  const ctx = narrativeContext(prince, run, encounter.house, devUnlockAll);
  const option = HOUSE_OPTIONS[scenario.house - 1]!.find((o) => o.id === optionId);
  if (!option) return null;
  const preview = previewOption(run, ctx, option, selection);
  if (!preview.ok) return null;
  return finishNarrative(run, preview.success, prince, ctx, optionId, !!option.exchange && joyPresent(ctx));
}

/** Close a house after its effects are applied, comparing Health against each chart's own capacity. */
export function finishNarrative(
  run: Run, next: Run, prince: Prince, ctx: NarrativeContext, optionId: string, joy: boolean,
): Run | null {
  const encounter = run.encounter;
  if (encounter?.kind !== "narrative" || encounter.resolved) return null;
  const nodeId = run.map.currentNodeId;
  const house = HOUSES[encounter.house - 1]!;
  const combusts = newlyCombusted(runChart(prince.chart, next), run.state, next.state, ctx.placements);
  return {
    ...next,
    encounter: { ...encounter, resolved: true, joy },
    map: {
      ...run.map,
      outcomes: {
        ...run.map.outcomes,
        [nodeId]: { nodeId, kind: "narrative", summary: `${house.name} · ${optionId}`, lightDelta: next.light - run.light, combusts },
      },
    },
  };
}
