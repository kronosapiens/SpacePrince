import { ACTION_NAME } from "@/copy/encounter";
import { displayStat, STAT_LABEL } from "@/game/relational";
import { occupantLean, STAT_STOP, type NarrativeScenario, type Occupant, type Option, type Outcome, type Refusal } from "@/game/narrative";
import type { Polarity } from "@/game/types";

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
const MINUS = "−";

/** An option's line: the scene's, or the shared one for the fallback leave. */
export function optionLine(scenario: NarrativeScenario, option: Option): string {
  return scenario.lines[option.id] ?? FALLBACK_LEAVE_LINE;
}

export interface EffectTextPart {
  text: string;
  kind?: Polarity | "Light";
}

/** One effect's words. The first names who takes it; the rest refer back. */
function effectParts(effect: Outcome, who: string, named: boolean, each: boolean): EffectTextPart[] {
  switch (effect.kind) {
    case "tension": {
      const polarity: Polarity = effect.delta < 0 ? "Testimony" : "Affliction";
      return [{ text: `${ACTION_NAME[polarity]} ${Math.abs(effect.delta)}`, kind: polarity }, { text: ` on ${who}` }];
    }
    case "gain": {
      const amount = `${effect.amount < 0 ? MINUS : "+"}${displayStat(effect.stat, Math.abs(effect.amount))} ${STAT_LABEL[effect.stat]}`;
      return [{ text: `${amount}${named ? (each ? " each" : "") : ` on ${who}`}` }];
    }
    case "uncombust": return [{ text: "call it back at half Composure" }];
    case "restore": return [{ text: "restore all of its Composure" }];
    case "return": return [{ text: "call it back or restore it in full" }];
  }
}

/** The option's aside: the Light expended, then the tension, then the rest in
 *  the order they apply. The amounts are the house's terms; the chart preview
 *  shows actual changes. */
export function describeOptionParts(option: Option): EffectTextPart[] {
  const each = option.target === "each";
  const who = !each ? "a chosen planet"
    : option.effects.some((e) => e.kind === "return") ? "each planet that needs it" : "each lit planet";
  const effects = [...option.effects.filter((e) => e.kind === "tension"), ...option.effects.filter((e) => e.kind !== "tension")];
  const parts: EffectTextPart[][] = [
    ...(option.cost ? [[{ text: "Expend " }, { text: `${option.cost} Light`, kind: "Light" as const }]] : []),
    ...effects.map((e, i) => effectParts(e, who, i > 0, each)),
  ];
  return parts.length ? parts.flatMap((p, i) => i ? [{ text: " · " }, ...p] : p) : [{ text: LEAVE_ASIDE }];
}

/** Why an option, or one planet, cannot take it. */
export function refusalReason(refusal: Refusal): string {
  switch (refusal.kind) {
    case "light": return `Requires ${refusal.cost} Light; you have ${refusal.light}.`;
    case "stop": return `${refusal.planet}'s ${STAT_LABEL[refusal.stat]} is already at ${displayStat(refusal.stat, STAT_STOP)}.`;
    case "planet": return "No eligible planets can carry this choice.";
  }
}

const TERMS: Record<number, string> = { 1: "better", 0: "unchanged", [-1]: "worse" };

/** The planets in the house and how they change its terms (`withOccupants`). */
export function occupantLine(occupants: readonly Occupant[]): string | null {
  const names = occupants.map((o) => o.planet);
  if (!names.length) return null;
  const who = names.length === 1 ? `${names[0]} is` : `${names.slice(0, -1).join(", ")} and ${names.at(-1)} are`;
  return `${who} in this house: the terms are ${TERMS[occupantLean(occupants)]}.`;
}
