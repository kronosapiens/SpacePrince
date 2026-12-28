import { RESPONSES, type HouseOffers, type Offer, type PlanetEffect, type Response } from "@/data/house-offers";
import { getEffectiveStatsFromPlacement } from "./relational";
import type { PlanetName, PlanetPlacement, Prince, Run } from "./types";

export type Choice = Response | "joy" | "leave";
export type Selection = { chosen?: PlanetName; partner?: PlanetName };

export interface NarrativeContext {
  joyPlanet: PlanetName | null;
  unlocked: PlanetName[];
  perPlanetState: Run["state"];
  /** The run's chart, including the current gains. */
  placements: Prince["chart"]["planets"];
  /** Unlocked occupants count even when dark. */
  occupants: Pick<PlanetPlacement, "planet" | "dignity">[];
}

export const joyPresent = (ctx: NarrativeContext): boolean =>
  !!ctx.joyPlanet && ctx.unlocked.includes(ctx.joyPlanet) && ctx.perPlanetState[ctx.joyPlanet].tension === 0;

const TRAINING_STATS = ["resolve", "testimony", "affliction"] as const;
const taughtStat = (effect: PlanetEffect) =>
  effect.healing ? "testimony" : effect.damage ? "affliction" : "resolve";

/** Eligibility depends on the arrival chart. A drawn Light price can still be unaffordable. */
export function eligibleResponses(house: HouseOffers, ctx: NarrativeContext) {
  const planets = ctx.unlocked.map((name) => {
    const placement = ctx.placements[name];
    const stats = getEffectiveStatsFromPlacement(placement);
    return { name, ...stats, health: stats.resolve - ctx.perPlanetState[name].tension, gains: placement.gains };
  });
  const lit = planets.filter((p) => p.health > 0);

  function accepts(p: typeof planets[number], effect: PlanetEffect) {
    const { target, stamina = 0, healing = 0, damage = 0, earnedStaminaCost = 0 } = effect;
    const earned = p.gains?.resolve ?? 0;
    if (earned < earnedStaminaCost || earned + stamina > 144) return false;
    if ((p.gains?.testimony ?? 0) + healing > 24 || (p.gains?.affliction ?? 0) + damage > 24) return false;
    if (typeof effect.healthCost === "number" && p.health < effect.healthCost) return false;
    if (effect.damageCost && p.affliction - effect.damageCost < 12) return false;
    if (effect.restore && p.health >= p.resolve + stamina - earnedStaminaCost) return false;

    if (target === "dark") return p.health <= 0;
    if (target === "unlocked" || target === "student" || target === "teacher") return true;
    if (p.health <= 0) return false;
    if (target === "leastHealth") return lit.every((q) => p.health <= q.health);
    const stat = taughtStat(effect);
    if (target === "lowestStat") return TRAINING_STATS.every((key) => p[stat] <= p[key]);
    if (target === "leader") return lit.every((q) => p[stat] >= q[stat]);
    return true;
  }

  // Selections follow effect order. Even a one-sided lesson needs a teacher.
  function offerSelections({ planets: [first, second] }: Offer): Selection[] {
    if (!first) return [{}];
    const lesson = first.target === "student" ? taughtStat(first) : undefined;
    const selections: Selection[] = [];
    for (const p of planets) {
      if (!accepts(p, first)) continue;
      if (!second && !lesson) {
        selections.push({ chosen: p.name });
        continue;
      }
      for (const q of planets) {
        if (q === p || (second && !accepts(q, second))) continue;
        if (lesson && (q[lesson] <= p[lesson] || (p.health <= 0 && q.health <= 0))) continue;
        selections.push({ chosen: p.name, partner: q.name });
      }
    }
    return selections;
  }

  const responses = RESPONSES.map((id) => ({
    id, offer: house.offers[id], selections: offerSelections(house.offers[id]),
  })).filter((row) => row.selections.length);
  const joy = house.joy && joyPresent(ctx) ? offerSelections(house.joy) : [];
  return { responses, joy };
}

// On the 12-lattice: a response starts at 60, a sixth of 360, and each step of dignity moves it by 12.
const DIGNITY = { Exaltation: 24, Domicile: 12, Neutral: 0, Detriment: -12, Fall: -24 };

export function responseWeights(house: HouseOffers, ctx: NarrativeContext, first?: Response) {
  const weights: Partial<Record<Response, number>> = {};
  const dignity = ctx.occupants.reduce((sum, p) => sum + DIGNITY[p.dignity], 0);
  if (house.group === "favorable") {
    if (!first) return weights;
    const restores = (id: Response) => house.offers[id].planets.some((p) => p.restore);
    const firstRestores = restores(first);
    for (const id of RESPONSES) weights[id] = restores(id) === firstRestores ? 60 - dignity : 60 + dignity;
    return weights;
  }
  // With all six Labor responses eligible and zero combined dignity,
  // about 61% of pairs include a free option and 14% contain two pure losses.
  for (const id of RESPONSES) {
    const { lightCost, planets } = house.offers[id];
    const cost = lightCost || planets.some((p) => p.healthCost || p.damageCost || p.earnedStaminaCost);
    if (!cost) weights[id] = 60 + dignity;
    else if (house.group === "angular") weights[id] = 60 - dignity;
    else if (planets.some((p) => p.restore || p.stamina || p.healing || p.damage || p.fortune)) {
      weights[id] = planets.some((p) => p.stamina === 24) ? 60 : 36;
    } else weights[id] = 84 - dignity;
  }
  return weights;
}

/** Draw up to two responses without replacement, then offer Joy independently. */
export function drawResponses(house: HouseOffers, ctx: NarrativeContext, rng: () => number) {
  const { responses: pool, joy } = eligibleResponses(house, ctx);
  const options: { id: Choice; offer: Offer; selections: Selection[] }[] = [];
  let weights = responseWeights(house, ctx);
  while (pool.length && options.length < 2) {
    const total = pool.reduce((sum, { id }) => sum + (weights[id] ?? 1), 0);
    let roll = rng() * total;
    const index = pool.findIndex(({ id }) => (roll -= weights[id] ?? 1) < 0);
    const row = pool.splice(index, 1)[0]!;
    options.push(row);
    if (house.group === "favorable" && options.length === 1) weights = responseWeights(house, ctx, row.id);
  }
  if (joy.length && house.joy) options.push({ id: "joy", offer: house.joy, selections: joy });
  if (!options.length) options.push({ id: "leave", offer: { planets: [] }, selections: [{}] });
  return options;
}
