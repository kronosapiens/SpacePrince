import { chartRuler, seededChart } from "./chart";
import { NARRATIVE_NODE_PROB, PLANETS } from "./data";
import { hashString, mulberry32 } from "./rng";
import type { NodeContent, PlanetName } from "./types";

export function rollNodeContent(rng: () => number): NodeContent {
  return rng() < NARRATIVE_NODE_PROB ? { kind: "narrative" } : { kind: "relational" };
}

/** Draw the house or Other separately from the responses, opening move and Fortune. */
export function rollArrival(kind: NodeContent["kind"], arrivalSeed: number) {
  const draw = mulberry32(hashString(`identity_${arrivalSeed}`))();
  return kind === "narrative"
    ? { kind, house: 1 + Math.floor(draw * 12) }
    : { kind, opponentSeed: Math.floor(draw * 2 ** 31) };
}

/** The first unlocked planet in a shuffled order rules the encounter. */
export function seedRuler(opponentSeed: number, unlocked: readonly PlanetName[]): PlanetName {
  const rng = mulberry32(hashString(`${opponentSeed}_ruler_order`));
  const order = [...PLANETS];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const ruler = order.find((planet) => unlocked.includes(planet));
  if (!ruler) throw new Error("seedRuler requires at least one unlocked planet");
  return ruler;
}

/** Deterministically reject candidate seeds until the generated chart has this ruler. */
export function opponentSeedForRuler(opponentSeed: number, ruler: PlanetName): number {
  const retry = mulberry32(hashString(`${opponentSeed}_encounter_ruler`));
  let candidate = opponentSeed;
  while (chartRuler(seededChart(candidate, "")) !== ruler) {
    candidate = Math.floor(retry() * 2 ** 31);
  }
  return candidate;
}
