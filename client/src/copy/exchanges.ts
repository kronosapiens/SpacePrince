import type { Offer, PlanetEffect } from "@/data/house-offers";
import type { Selection } from "@/game/narrative";
import type { PlanetName } from "@/game/types";
import { type Change, EXCHANGE, STAT_LABEL } from "./interface";

const stats = [
  ["stamina", "resolve"], ["healing", "testimony"],
  ["damage", "affliction"], ["fortune", "luck"],
] as const;

const targets = {
  lit: "lit planet", dark: "dark planet", unlocked: "planet",
  student: "student", teacher: "teacher", leastHealth: "lit planet with the least Health",
  leader: "leader", lowestStat: "lit planet",
} satisfies Record<PlanetEffect["target"], string>;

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
    if (first.target === "leader") return `Choose a lit planet with the most ${stat}.`;
    if (first.target === "lowestStat") return `Choose a lit planet where ${stat} is lowest, excluding Fortune.`;
    return `${second ? "First choose" : "Choose"} a ${targets[first.target]}.`;
  }
  if (second && !partner) return `${chosen} selected. Now choose a ${targets[second.target]}.`;
  return partner ? `${chosen} and ${partner} selected.` : `${chosen} selected.`;
}

type Part = string | Change;

function terms(effect: PlanetEffect, health?: number): Part[] {
  const { healthCost, damageCost, earnedStaminaCost, restore } = effect;
  const parts: Part[] = [];
  if (damageCost) parts.push(" ", { unit: "affliction", value: -damageCost });
  if (earnedStaminaCost) parts.push(" ", { unit: "resolve", value: -earnedStaminaCost }, " (earned)");
  if (healthCost) {
    const paid = healthCost === "all" ? health : healthCost;
    parts.push(" ", { unit: "health", value: paid === undefined ? "all" : -paid });
  }
  if (restore) parts.push(health === undefined ? " up to " : " ", { unit: "health", value: health ?? restore });
  for (const [key, unit] of stats) {
    const value = effect[key];
    if (value) parts.push(" ", { unit, value });
  }
  return parts;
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
  if (lightCost) parts.push({ unit: "light", value: -lightCost });
  const rows = planets.map((effect, i) => {
    const planet = i ? partner : chosen;
    return { planet, target: effect.target, terms: terms(effect, planet && healthChanges[planet]) };
  });
  const [first, second] = rows;
  if (!first) return lightCost ? parts : ["No change"];
  if (lightCost) parts.push(" · ");
  if (second && (first.target === second.target || second.target === "teacher") && sameTerms(first.terms, second.terms)) {
    const other = second.target === "teacher" ? "the teacher" : `another ${targets[second.target]}`;
    const names = chosen ? `${chosen} and ${partner ?? other}`
      : second.target === "teacher" ? "Student and teacher" : `Two ${targets[first.target]}s`;
    parts.push(`${names} each`, ...first.terms);
    return parts;
  }
  for (const [index, row] of rows.entries()) {
    if (index) parts.push(" · ");
    const name = index && row.target === "unlocked" ? "Another"
      : index && row.target === first.target ? `Another ${targets[row.target]}` : `A ${targets[row.target]}`;
    parts.push(row.planet ?? name, ...row.terms);
    if (!row.planet && row.target === "lowestStat") parts.push(" if it’s the lowest stat");
  }
  return parts;
}
