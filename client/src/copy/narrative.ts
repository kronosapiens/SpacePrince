import { ACTION_NAME } from "@/copy/encounter";
import { displayStat, STAT_LABEL } from "@/game/relational";
import { DIGNITY_STEP, joyPresent, occupantLean, type NarrativeContext, type NarrativeScenario, type Occupant, type Option, type Outcome } from "@/game/narrative";
import type { PlanetName, Polarity } from "@/game/types";

/** A house's name, by house number less one: the scene's heading and the map's
 *  card for a reachable narrative encounter. */
export const HOUSE_NAMES = [
  "First House", "Second House", "Third House", "Fourth House",
  "Fifth House", "Sixth House", "Seventh House", "Eighth House",
  "Ninth House", "Tenth House", "Eleventh House", "Twelfth House",
];

/** The line of the leave a house adds when nothing else can be taken; every
 *  house shares it. */
const FALLBACK_LEAVE_LINE = "Go on your way.";
/** The aside of an option that changes nothing. */
const LEAVE_ASIDE = "Leave";
/** What follows the joy planet's name at the head of a joy option's aside. */
const JOY_LABEL = "'s Joy";
/** A gain to the Health stat, named apart from what a planet has left. */
const MAX_HEALTH = `max ${STAT_LABEL.resolve}`;
const MINUS = "−";

/** An option's line: the scene's, or the shared one for the fallback leave. */
export function optionLine(scenario: NarrativeScenario, option: Option): string {
  return scenario.lines[option.id] ?? FALLBACK_LEAVE_LINE;
}

export interface EffectTextPart {
  text: string;
  kind?: Polarity | "Light" | PlanetName;
}

/** One effect's words. The first names who takes it; the rest refer back.
 *  A stat change on each planet says only "each". */
function effectParts(effect: Outcome, who: string, named: boolean, each: boolean): EffectTextPart[] {
  switch (effect.kind) {
    case "tension": {
      const polarity: Polarity = effect.delta < 0 ? "Testimony" : "Affliction";
      return [{ text: `${ACTION_NAME[polarity]} ${Math.abs(effect.delta)}`, kind: polarity }, { text: ` on ${who}` }];
    }
    case "gain": {
      const label = effect.stat === "resolve" ? MAX_HEALTH : STAT_LABEL[effect.stat];
      const amount = `${effect.amount < 0 ? MINUS : "+"}${displayStat(effect.stat, Math.abs(effect.amount))} ${label}`;
      return [{ text: `${amount}${each ? " each" : named ? "" : ` on ${who}`}` }];
    }
    case "uncombust": return [{ text: "call it back at half Health" }];
    case "restore": return [{ text: "heal it in full" }];
    case "return": return [{ text: "call back or heal all" }];
  }
}

/** The option's aside: the Light expended, then the tension, then the rest in
 *  the order they apply. The amounts are the house's terms; the chart preview
 *  shows actual changes. With the scene's context, a joy option's aside opens
 *  with its planet's name, marked as the planet while it is at full Health. */
export function describeOptionParts(option: Option, ctx?: NarrativeContext): EffectTextPart[] {
  const each = option.target === "each";
  const who = each ? "each lit planet" : "a chosen planet";
  const effects = [...option.effects.filter((e) => e.kind === "tension"), ...option.effects.filter((e) => e.kind !== "tension")];
  const joy = option.joy && ctx?.joyPlanet;
  const parts: EffectTextPart[][] = [
    ...(joy ? [[joyPresent(ctx!) ? { text: joy, kind: joy } : { text: joy }, { text: JOY_LABEL }]] : []),
    ...(option.cost ? [[{ text: "Expend " }, { text: `${option.cost} Light`, kind: "Light" as const }]] : []),
    ...effects.map((e, i) => effectParts(e, who, i > 0, each)),
  ];
  return parts.length ? parts.flatMap((p, i) => i ? [{ text: " · " }, ...p] : p) : [{ text: LEAVE_ASIDE }];
}

const TERMS: Record<number, string> = { 1: "better", [-1]: "worse" };

/** The planets in the house whose dignity counts, and how they change its
 *  terms (`withOccupants`); no line when they leave the terms as they are. */
export function occupantLine(occupants: readonly Occupant[]): string | null {
  const terms = TERMS[occupantLean(occupants)];
  if (!terms) return null;
  const clauses = occupants.filter((o) => DIGNITY_STEP[o.dignity]).map((o) => `${o.planet} is in ${o.dignity.toLowerCase()}`);
  const who = clauses.length === 1 ? clauses[0] : `${clauses.slice(0, -1).join(", ")} and ${clauses.at(-1)}`;
  return `${who}: the terms are ${terms}.`;
}
