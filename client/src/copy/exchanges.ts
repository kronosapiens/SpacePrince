import type { Offer, PlanetEffect } from "@/data/house-offers";
import type { Selection } from "@/game/narrative";
import type { PlanetName } from "@/game/types";
import { type Change, EXCHANGE, STAT_LABEL } from "./interface";

const stats = [
  ["stamina", "resolve"], ["healing", "testimony"],
  ["damage", "affliction"], ["fortune", "luck"],
] as const;

function recipient(target: PlanetEffect["target"]) {
  if (target === "leastHealth") return "a planet with the least Health";
  if (target === "leader") return "a leader";
  if (target === "student") return "a student";
  return "a planet";
}

export function exchangePrompt(offer: Offer | undefined, { chosen, partner }: Selection): string {
  if (!offer) return "Choose a response.";
  const [first, second] = offer.planets;
  if (!first) return offer.lightCost ? `Spend ${EXCHANGE.light(offer.lightCost)}.` : "Leave without changing your chart.";
  const gain = stats.find(([key]) => first[key]);
  const stat = gain && STAT_LABEL[gain[1]];
  if (first.target === "student") {
    if (!chosen) return `Choose a student, then a teacher with more ${stat}.`;
    return partner ? `${chosen} learns from ${partner}.` : `Choose a teacher with more ${stat} than ${chosen}.`;
  }
  if (!chosen) {
    if (first.target === "leader") return `Choose a planet with the most ${stat}.`;
    if (first.target === "lowestStat") return `Choose a planet where ${stat} is lowest, excluding Fortune.`;
    if (second && first.healthCost && !gain) return "First choose a planet to pay.";
    return `${second ? "First choose" : "Choose"} ${recipient(first.target)}.`;
  }
  if (second && !partner) return `${chosen} selected. Now choose another planet.`;
  return partner ? `${chosen} and ${partner} selected.` : `${chosen} selected.`;
}

type Part = string | Change;

function terms(effect: PlanetEffect, health?: number) {
  const { healthCost, damageCost, earnedStaminaCost, restore } = effect;
  const gains: Part[] = [];
  for (const [key, unit] of stats) {
    const value = effect[key];
    if (!value) continue;
    if (gains.length) gains.push(" and ");
    gains.push({ unit, value });
  }
  if (restore) {
    if (gains.length) gains.push(" and ");
    if (health === undefined) gains.push(gains.length ? "up to " : "Up to ");
    gains.push({ unit: "health", value: health ?? restore });
  }
  const cost: Part[] = [];
  if (damageCost) cost.push({ unit: "affliction", value: -damageCost });
  if (earnedStaminaCost) cost.push({ unit: "resolve", value: -earnedStaminaCost }, " (earned)");
  if (healthCost) {
    const paid = healthCost === "all" ? health : healthCost;
    cost.push({ unit: "health", value: paid === undefined ? "all" : -paid });
  }
  return { gains, cost };
}

function sameTerms(a: Part[], b: Part[]) {
  return a.length === b.length && a.every((part, i) => {
    const other = b[i];
    return typeof part === "string" ? part === other
      : typeof other === "object" && part.unit === other.unit && part.value === other.value;
  });
}

export function exchangeAside(
  { planets, lightCost }: Offer, { chosen, partner }: Selection, joyPlanet?: PlanetName | null,
  healthChanges: Partial<Record<PlanetName, number>> = {},
): Part[] {
  const parts: Part[] = [];
  if (joyPlanet) parts.push(`${joyPlanet}’s Joy · `);
  const rows = planets.map((effect, i) => {
    const planet = i ? partner : chosen;
    return { planet, target: effect.target, ...terms(effect, planet && healthChanges[planet]) };
  });
  const [first, second] = rows;
  if (!first) return lightCost ? [{ unit: "light", value: -lightCost }] : ["No change"];
  if (second && (first.target === second.target || second.target === "teacher")
      && sameTerms(first.gains, second.gains) && sameTerms(first.cost, second.cost)) {
    const other = second.target === "teacher" ? "the teacher" : "another planet";
    const names = chosen ? `${chosen} and ${partner ?? other}`
      : second.target === "teacher" ? "student and teacher" : "two planets";
    parts.push(...first.gains, ` each to ${names}`);
    if (first.cost.length) parts.push(" for ", ...first.cost, " each");
    return parts;
  }
  // A donor can be selected first even though the benefit reads first.
  if (second && !first.gains.length) rows.reverse();
  const other = first.target === "leader" ? "another planet" : "another";
  for (const [index, row] of rows.entries()) {
    const { planet, target, gains, cost } = row;
    const name = planet ?? (index ? other : recipient(target));
    if (index) parts.push(gains.length ? " · " : " for ");
    if (gains.length) {
      parts.push(...gains, ` to ${name}`);
      if (!planet && target === "lowestStat") parts.push(" if it’s the lowest stat");
      if (cost.length) parts.push(" for ", ...cost);
    } else {
      parts.push(...cost, ` from ${name}`);
    }
  }
  if (lightCost) parts.push(" for ", { unit: "light", value: -lightCost });
  return parts;
}
