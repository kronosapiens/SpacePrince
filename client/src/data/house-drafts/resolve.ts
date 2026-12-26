import { remainingResolve } from "@/game/combust";
import { finishNarrative, narrativeContext, type NarrativeContext, type Selection } from "@/game/narrative";
import { hashString, mulberry32 } from "@/game/rng";
import type { Prince, Run } from "@/game/types";
import { drawResponses, offerSelections } from "./draw";
import { HOUSE_DRAFTS, type Offer, type Response } from "./index";

type Choice = Response | "joy" | "leave";

/** Draw once for the visit. Every preview starts from the same arrival state. */
export function draftVisit(run: Run, prince: Prince, context?: NarrativeContext) {
  const encounter = run.encounter;
  if (encounter?.kind !== "narrative" || encounter.resolved) return null;
  const draft = HOUSE_DRAFTS.find((d) => d.house === encounter.house);
  if (!draft) return null;
  const ctx = context ?? narrativeContext(prince, run, encounter.house);
  const rng = mulberry32(hashString(`house_${run.seed}_${run.map.seed}_${run.map.currentNodeId}`));
  const { responses, joy } = drawResponses(draft, ctx, rng);

  function option(id: Choice, offer: Offer) {
    const selections = run.light < (offer.lightCost ?? 0) ? [] : offerSelections(ctx, offer);
    return { id, offer, selections };
  }
  const options = responses.map((id) => option(id, draft.offers[id]));
  if (joy && draft.joy) options.push(option("joy", draft.joy));
  if (!options.length) options.push(option("leave", { planets: [] }));

  function resolve(id: Choice, { chosen, partner }: Selection = {}): Run | null {
    const row = options.find((o) => o.id === id);
    if (!row?.selections.some((s) => s.chosen === chosen && s.partner === partner)) return null;
    const state = { ...run.state };
    const gains = { ...run.gains };
    const light = run.light - (row.offer.lightCost ?? 0);
    for (const [i, effect] of row.offer.planets.entries()) {
      const planet = (i === 0 ? chosen : partner)!;
      const before = run.gains[planet];
      const capacity = (effect.constitution ?? 0) - (effect.earnedConstitutionCost ?? 0);
      gains[planet] = {
        resolve: before.resolve + capacity,
        affliction: before.affliction + (effect.damage ?? 0) - (effect.damageCost ?? 0),
        testimony: before.testimony + (effect.healing ?? 0),
        luck: before.luck + (effect.fortune ?? 0),
      };
      // Move the deficit with the capacity so only payment and restoration change Health.
      const health = remainingResolve(ctx.placements[planet], run.state[planet]);
      const paid = effect.healthCost === "all" ? health : Math.min(health, effect.healthCost ?? 0);
      state[planet] = { tension: Math.max(0, run.state[planet].tension + capacity + paid - (effect.restore ?? 0)) };
    }
    return finishNarrative(run, { ...run, state, gains, light }, prince, ctx, id, id === "joy");
  }
  return { options, resolve };
}
