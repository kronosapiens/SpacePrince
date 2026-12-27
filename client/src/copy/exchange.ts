import type { Offer, PlanetEffect } from "@/data/house-offers";
import type { Selection } from "@/game/narrative";
import { STAT_LABEL } from "@/game/relational";
import type { PlanetName } from "@/game/types";

export const EXCHANGE = {
  light: (amount: number) => `${amount} Light`,
  leave: "Leave",
  endsRun: "No lit planets remain. The run ends.",
} as const;

const stats = [
  ["constitution", STAT_LABEL.resolve], ["healing", STAT_LABEL.testimony],
  ["damage", STAT_LABEL.affliction], ["fortune", STAT_LABEL.luck],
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
  const stat = stats.find(([key]) => first[key])?.[1];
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

interface Part {
  text: string;
  kind?: "Light" | "Affliction";
}

function terms(effect: PlanetEffect, health?: number) {
  const { healthCost, damageCost, earnedConstitutionCost, restore, target } = effect;
  const amount = (limit: number) => `${health ?? `up to ${limit}`} Health`;
  const cost = healthCost === "all" ? `${health ?? "all"} Health`
    : healthCost ? amount(healthCost)
    : damageCost ? `${damageCost} Damage`
    : earnedConstitutionCost ? `${earnedConstitutionCost} earned Constitution` : "";
  const gains = stats.filter(([key]) => effect[key]).map(([key, label]) => `${effect[key]} ${label}`).join(" and ");
  return { target, cost, restore: restore ? amount(restore) : "", gains };
}

export function exchangeAside(
  { planets, lightCost }: Offer, { chosen, partner }: Selection, joyPlanet?: PlanetName | null,
  healthChanges: Partial<Record<PlanetName, number>> = {},
): Part[] {
  const parts: Part[] = [];
  if (joyPlanet) parts.push({ text: `${joyPlanet}’s Joy · ` });
  if (lightCost) parts.push({ text: "Spend " }, { text: EXCHANGE.light(lightCost), kind: "Light" });
  const rows = planets.map((effect, i) => {
    const planet = i ? partner : chosen;
    return { planet, ...terms(effect, planet && healthChanges[planet]) };
  });
  const [first, second] = rows;
  if (!first) return lightCost ? parts : [{ text: "No change" }];
  const sharedPrice: Part | undefined = first.cost && first.cost === second?.cost
    ? { text: first.cost, kind: "Affliction" } : undefined;
  if (second && (first.target === second.target || second.target === "teacher")
    && first.cost === second.cost && first.restore === second.restore && first.gains === second.gains) {
    const other = second.target === "teacher" ? "the teacher" : `another ${targets[second.target]}`;
    const names = chosen ? `${chosen} and ${partner ?? other}`
      : second.target === "teacher" ? "Student and teacher" : `Two ${targets[first.target]}s`;
    if (sharedPrice) parts.push({ text: `${names} each pay ` }, sharedPrice, { text: ` for +${first.gains}` });
    else if (first.restore) parts.push({ text: `${names} each regain ${first.restore}` });
    else parts.push({ text: `${names} each gain ${first.gains}` });
    return parts;
  }
  if (sharedPrice) parts.push({ text: "Each pays " }, sharedPrice, { text: " · " });
  for (const [index, { target, restore, gains, cost, planet }] of rows.entries()) {
    const name = sharedPrice ? (index ? "Second" : "First")
      : index && target === "unlocked" ? "Another" : `A ${targets[target]}`;
    if (index || lightCost) parts.push({ text: " · " });
    parts.push({ text: planet ?? name });
    if (cost && !sharedPrice) parts.push({ text: " pays " }, { text: cost, kind: "Affliction" });
    if (restore) parts.push({ text: `${cost ? " for" : " regains"} ${restore}` });
    if (gains) {
      const prefix = restore ? " and gains " : cost && !sharedPrice ? " for +" : " gains ";
      const suffix = !chosen && target === "lowestStat" ? " if it’s the lowest stat" : "";
      parts.push({ text: `${prefix}${gains}${suffix}` });
    }
  }
  return parts;
}
