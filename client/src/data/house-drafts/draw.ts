import { remainingResolve } from "@/game/combust";
import { joyPresent, STAT_STOP, TRAINING_STATS, type NarrativeContext, type Selection } from "@/game/narrative";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import type { HouseDraft, Offer, PlanetEffect, Response } from "./index";

const taughtStat = (effect: PlanetEffect) =>
  effect.healing ? "testimony" : effect.damage ? "affliction" : "resolve";

/** Selections follow effect order. A student always needs a teacher as partner. */
export function offerSelections(ctx: NarrativeContext, offer: Offer): Selection[] {
  const [first, second] = offer.planets;
  if (!first) return [{}];
  const planets = ctx.unlocked.map((name) => {
    const placement = ctx.placements[name];
    return {
      name,
      ...getEffectiveStatsFromPlacement(placement),
      health: remainingResolve(placement, ctx.perPlanetState[name]),
      gains: placement.gains,
    };
  });
  const lit = planets.filter((p) => p.health > 0);

  function accepts(p: typeof planets[number], effect: PlanetEffect) {
    const { target, constitution = 0, healing = 0, damage = 0, earnedConstitutionCost = 0 } = effect;
    const earned = p.gains?.resolve ?? 0;
    if (earned < earnedConstitutionCost || earned + constitution > 144) return false;
    if ((p.gains?.testimony ?? 0) + healing > 24 || (p.gains?.affliction ?? 0) + damage > 24) return false;
    if (effect.damageCost && p.affliction - effect.damageCost < STAT_STOP) return false;
    if (effect.restore && p.health >= p.resolve + constitution - earnedConstitutionCost) return false;

    if (target === "dark") return p.health <= 0;
    if (target === "unlocked" || target === "student" || target === "teacher") return true;
    if (p.health <= 0) return false;
    if (target === "leastHealth") return lit.every((q) => p.health <= q.health);
    const stat = taughtStat(effect);
    if (target === "lowestStat") return TRAINING_STATS.every((key) => p[stat] <= p[key]);
    if (target === "leader") return lit.every((q) => p[stat] >= q[stat]);
    return true;
  }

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

/** A price can still be unaffordable or cost the last lit planet. */
export function eligibleResponses(draft: HouseDraft, ctx: NarrativeContext) {
  const hasTargets = (offer: Offer) => offerSelections(ctx, offer).length > 0;
  const ids = Object.keys(draft.offers) as Response[];
  const responses = ids.filter((id) => hasTargets(draft.offers[id]));
  const joy = !!draft.joy && joyPresent(ctx) && hasTargets(draft.joy);
  return { responses, joy };
}

const DIGNITY = { Exaltation: 2, Domicile: 1, Neutral: 0, Detriment: -1, Fall: -2 };

export function responseWeights(draft: HouseDraft, ctx: NarrativeContext, first?: Response) {
  const weights: Partial<Record<Response, number>> = {};
  const dignity = ctx.occupants.reduce((sum, p) => sum + DIGNITY[p.dignity], 0);
  const ids = Object.keys(draft.offers) as Response[];
  if (draft.group === "favorable") {
    if (!first) return weights;
    const restores = (id: Response) => draft.offers[id].planets.some((p) => p.restore);
    const firstRestores = restores(first);
    for (const id of ids) weights[id] = restores(id) === firstRestores ? 10 - 2 * dignity : 10 + 2 * dignity;
    return weights;
  }
  const angular = draft.group === "angular";
  // With all six Labor responses eligible and zero combined dignity,
  // about 60% of pairs include a free option and 13% contain two pure losses.
  const free = angular ? 10 + 2 * dignity : 119 + 25 * dignity;
  const exchange = angular ? 10 - 2 * dignity : 79 + 6 * dignity;
  for (const id of ids) {
    const { lightCost, planets } = draft.offers[id];
    const cost = lightCost || planets.some((p) => p.healthCost || p.damageCost || p.earnedConstitutionCost);
    if (!cost) weights[id] = free;
    else if (angular || planets.some((p) => p.restore || p.constitution || p.healing || p.damage || p.fortune)) {
      weights[id] = exchange;
    } else weights[id] = 162 - 31 * dignity;
  }
  return weights;
}

/** Draw without replacement. The caller can supply weights when comparing chart rules. */
export function drawResponses(
  draft: HouseDraft, ctx: NarrativeContext, rng: () => number, override?: Partial<Record<Response, number>>,
) {
  const eligible = eligibleResponses(draft, ctx);
  let weights = override ?? responseWeights(draft, ctx);
  const weight = (id: Response) => weights[id] ?? 1;
  const pool = eligible.responses.filter((id) => weight(id) > 0);
  const responses: Response[] = [];
  while (pool.length && responses.length < 2) {
    if (!override && draft.group === "favorable" && responses.length === 1) {
      weights = responseWeights(draft, ctx, responses[0]);
    }
    const total = pool.reduce((sum, id) => sum + weight(id), 0);
    let roll = rng() * total;
    const index = pool.findIndex((id) => (roll -= weight(id)) < 0);
    responses.push(pool.splice(index, 1)[0]!);
  }
  return { responses, joy: eligible.joy };
}
