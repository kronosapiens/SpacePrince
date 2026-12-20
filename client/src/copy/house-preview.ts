import {
  DIGNITY_COST, houseHealthCost, JOY_FORTUNE, lowestStat, TRAINING_STATS,
  type Exchange, type NarrativeContext, type Occupant, type Option, type Selection,
} from "@/game/narrative";
import type { PlanetName } from "@/game/types";
import { STAT_LABEL } from "@/game/relational";
import type { EffectTextPart } from "./narrative";

export const HOUSE_PREVIEW = {
  title: "The twelve houses · Preview",
  gallery: "Gallery",
  startingLight: "Starting Light",
  light: (amount: number) => `${amount} Light`,
  healthy: "Healthy",
  injured: "Injured",
  reset: "Reset",
  leave: "Leave",
  dignity: ({ planet, dignity }: Occupant) => {
    const cost = DIGNITY_COST[dignity];
    return `${planet} in ${dignity.toLowerCase()} · Health cost ${cost > 0 ? "+" : "−"}${Math.abs(cost)}`;
  },
  joy: (planet: PlanetName, { chosen, partner }: Selection, exchange: NonNullable<Option["exchange"]>) => {
    const recipient = exchange.partner?.requires === "student" ? partner ?? "the student" : chosen ?? "the trained planet";
    return `${planet}'s Joy · +${JOY_FORTUNE} Fortune for ${recipient}`;
  },
} as const;

const labels = { ...STAT_LABEL, resolve: `max ${STAT_LABEL.resolve}` };

function trainedStats(terms: Exchange) {
  return TRAINING_STATS.filter((stat) => (terms[stat] ?? 0) > 0);
}

function gains(terms: Exchange): string {
  return trainedStats(terms).map((stat) => `+${terms[stat]} ${labels[stat]}`).join(" and ");
}

function introduction(house: number, terms: NonNullable<Option["exchange"]>): string {
  switch (house) {
    case 1: return "Choose a stat to train on one planet.";
    case 2: return "Spend Light to double the gain in max Health.";
    case 3: return "A stronger planet can teach a weaker one.";
    case 4: return "Choose whether to train one planet or two.";
    case 5: return "Train two different stats on one planet.";
    case 6: return "Choose how much work one planet takes on.";
    case 7: return `First planet ${gains(terms.chosen)} · Second planet ${gains(terms.partner!)}`;
    case 8: return `Choose how one planet gains ${terms.chosen.resolve} max Health.`;
    case 9: return "Train the lowest of max Health, Healing and Damage.";
    case 10: return "Train a planet in a stat where it leads or ties for first.";
    case 11: return "Help a lit planet with the least Health.";
    case 12: return `Gain ${terms.chosen.resolve} max Health and end at zero Health.`;
    default: return "";
  }
}

export function exchangePrompt(
  house: number, { chosen, partner }: Selection, terms: NonNullable<Option["exchange"]>,
  option: Option | undefined, ctx: NarrativeContext,
): string {
  if (!option) return introduction(house, terms);
  if (!option.exchange) return "Leave without changing your chart.";
  const { chosen: first, partner: second } = option.exchange;
  if (second?.requires === "student") {
    const stat = labels[trainedStats(second)[0]!];
    if (!chosen) return `Select a planet to teach ${stat}.`;
    return partner ? `${partner} learns from ${chosen} · ${gains(second)}`
      : `Select a lit planet with less ${stat} than ${chosen}.`;
  }
  if (first.lowest) {
    return chosen ? `${chosen} +${first.lowest} ${labels[lowestStat(ctx, chosen)]}`
      : `Select a planet to raise its lowest stat by ${first.lowest}.`;
  }
  const gain = gains(first);
  if (first.dark || first.health === "all") {
    if (!chosen) return first.dark ? "Select a dark planet." : "Select a lit planet to go dark.";
    return `${chosen} ${first.dark ? "stays" : "goes"} dark · ${gain}`;
  }
  if (first.testimony && second) {
    if (!chosen) return `Select the first planet for ${gain}.`;
    return `${chosen} ${gain} · ${partner ?? "Select the second for"} ${gains(second)}`;
  }
  if (!chosen) {
    if (first.requires === "leader") {
      const stat = labels[trainedStats(first)[0]!];
      return `Select a planet that leads in ${stat}.`;
    }
    if (first.requires === "leastHealth") return "Select a lit planet with the least Health.";
    return second?.resolve ? `Select the first of two planets for ${gain} each.` : `Select a planet for ${gain}.`;
  }
  if (second?.dark) {
    const damage = Math.abs(second.affliction!);
    return partner ? `${chosen} ${gain} · ${partner} −${damage} Damage`
      : `Select a dark planet to give up ${damage} Damage for ${chosen}.`;
  }
  if (!second) return `${chosen} ${gain}`;
  return partner ? `${chosen} and ${partner} ${gain} each` : `Select a second planet to share with ${chosen}.`;
}

/** The prompt names the gains. Each response tells the player who pays. */
export function exchangeAside(option: Option, { chosen, partner }: Selection, ctx: NarrativeContext): EffectTextPart[] {
  if (!option.exchange) return [{ text: "Everything stays as-is" }];
  const { chosen: first, partner: second } = option.exchange;
  const price = (terms: Exchange, planet?: PlanetName) =>
    terms.health === "all" ? "all" : houseHealthCost(terms.health, planet && ctx.placements[planet], ctx.occupants);
  const payment = (amount: Exchange["health"]): EffectTextPart => ({ text: `${amount} Health`, kind: "Affliction" });
  const cost = price(first, chosen);
  const health = payment(cost);
  const light: EffectTextPart = { text: HOUSE_PREVIEW.light(option.cost ?? 0), kind: "Light" };
  const who = chosen ?? "One planet";
  if (second?.requires === "student") {
    return [{ text: `${chosen ?? "The teacher"} pays ` }, health, { text: ` to give ${gains(second)}.` }];
  }
  if (second?.health && chosen) {
    if (!partner) return [{ text: `${chosen} pays ` }, health, { text: "." }];
    const other = price(second, partner);
    if (other === cost) return [{ text: `${chosen} and ${partner} both pay ` }, health, { text: "." }];
    return [{ text: `${chosen} pays ` }, health, { text: ` · ${partner} pays ` }, payment(other), { text: "." }];
  }
  if (first.testimony && second) {
    const payer = second.health ? "Both planets pay " : `${chosen ?? "The first planet"} pays `;
    return [{ text: payer }, health, { text: "." }];
  }
  if (second?.dark) return [
    { text: `${who} pays ` }, health, { text: `. ${partner ?? "A dark planet"} pays ${Math.abs(second.affliction!)} Damage.` },
  ];
  if (first.affliction && first.affliction < 0) {
    return [{ text: `${who} pays ` }, health, { text: ` and ${-first.affliction} Damage.` }];
  }
  const gain = first.lowest ? `+${first.lowest} to its lowest stat` : gains(first);
  if (first.dark) return [{ text: "Spend " }, light, { text: ` for ${gain} on ${chosen ?? "a dark planet"}.` }];
  if (first.health === "all") return [{ text: `${who} gives up ` }, health, { text: ` for ${gain}.` }];
  if (!first.health) return [{ text: `${gain} for ${chosen ?? "one planet"} at no cost.` }];
  if (option.cost || trainedStats(first).length > 1) {
    const price = option.cost ? [health, { text: " and " }, light] : [health];
    return chosen ? [{ text: `${chosen} pays ` }, ...price, { text: "." }] : [...price, { text: ` for ${gain}.` }];
  }
  return [{ text: second ? "Two planets each pay " : `${who} pays ` }, health, { text: ` for ${gain}.` }];
}
