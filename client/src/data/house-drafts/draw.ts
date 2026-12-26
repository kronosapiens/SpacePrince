import { remainingResolve } from "@/game/combust";
import { joyPresent, STAT_STOP, TRAINING_STATS, type NarrativeContext } from "@/game/narrative";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import type { HouseDraft, Offer, PlanetEffect, Response } from "./index";

const taughtStat = (effect: PlanetEffect) =>
  effect.healing ? "testimony" : effect.damage ? "affliction" : "resolve";

/** Check targets on arrival. A price can still be unaffordable or cost the last lit planet. */
export function eligibleResponses(draft: HouseDraft, ctx: NarrativeContext) {
  const planets = ctx.unlocked.map((name) => {
    const placement = ctx.placements[name];
    return {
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

  function hasTargets({ planets: [first, second] }: Offer) {
    if (!first) return true;
    return planets.some((p) => {
      if (!accepts(p, first)) return false;
      if (first.target === "student") {
        const stat = taughtStat(first);
        return planets.some((teacher) => teacher[stat] > p[stat] && (teacher.health > 0 || p.health > 0)
          && (!second || accepts(teacher, second)));
      }
      return !second || planets.some((q) => q !== p && accepts(q, second));
    });
  }

  const ids = Object.keys(draft.offers) as Response[];
  const responses = ids.filter((id) => hasTargets(draft.offers[id]));
  const joy = !!draft.joy && joyPresent(ctx) && hasTargets(draft.joy);
  return { responses, joy };
}

/** Draw without replacement. The caller can supply weights when comparing chart rules. */
export function drawResponses(
  draft: HouseDraft, ctx: NarrativeContext, rng: () => number, weights: Partial<Record<Response, number>> = {},
) {
  const eligible = eligibleResponses(draft, ctx);
  const weight = (id: Response) => weights[id] ?? 1;
  const pool = eligible.responses.filter((id) => weight(id) > 0);
  const responses: Response[] = [];
  while (pool.length && responses.length < 2) {
    const total = pool.reduce((sum, id) => sum + weight(id), 0);
    let roll = rng() * total;
    const index = pool.findIndex((id) => (roll -= weight(id)) < 0);
    responses.push(pool.splice(index, 1)[0]!);
  }
  return { responses, joy: eligible.joy };
}
