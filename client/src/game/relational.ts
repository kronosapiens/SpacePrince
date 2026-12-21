import { FORTUNE_BONUS } from "./data";
import type {
  Chart,
  PlanetName,
  PlanetPlacement,
  PlanetStats,
  Polarity,
} from "./types";

/** The chance one stat-weighted action draw gives Affliction —
 *  `affliction / (affliction + testimony)`. No planet has a zero in either
 *  stat, so no draw is fully deterministic. */
export function afflictionChance(stats: PlanetStats): number {
  const total = stats.affliction + stats.testimony;
  return total > 0 ? stats.affliction / total : 1;
}

/** One stat-weighted action draw. The opponent's precommitted action each turn
 *  comes from one or two of these (`opponent-move.ts`); the player chooses theirs. */
export function drawValence(stats: PlanetStats, rng: () => number): Polarity {
  return rng() < afflictionChance(stats) ? "Affliction" : "Testimony";
}

function fortuneBonus(p: PlanetPlacement, key: keyof PlanetStats): number {
  return p.fortunate === "relational" && (key === "affliction" || key === "testimony") ? FORTUNE_BONUS : 0;
}

export function getEffectiveStatsFromPlacement(p: PlanetPlacement): PlanetStats {
  const stat = (key: keyof PlanetStats) =>
    Math.max(0, p.base[key] + p.buffs[key] + (p.gains?.[key] ?? 0) + fortuneBonus(p, key));
  return {
    affliction: stat("affliction"),
    testimony: stat("testimony"),
    resolve: stat("resolve"),
    luck: stat("luck"),
  };
}

export function getEffectiveStats(chart: Chart, planet: PlanetName): PlanetStats {
  return getEffectiveStatsFromPlacement(chart.planets[planet]);
}

// Healing leads, matching the verb pair in the panel's action buttons.
export const STAT_KEYS = ["testimony", "affliction", "resolve", "luck"] as const;

/** The one player-facing name per stat — there is no second, "inner" vocabulary.
 *  These are the words on the headline and the table alike. */
export const STAT_LABEL: Record<keyof PlanetStats, string> = {
  affliction: "Damage",
  testimony: "Healing",
  resolve: "Health",
  luck: "Fortune",
};

export interface StatRow {
  key: keyof PlanetStats;
  label: string;
  /** Innate base stat. */
  core: number;
  /** Sign-derived buffs: element + modality, plus in-sect luck. */
  placement: number;
  /** The player's gains from house choices or the Other's map bonuses. */
  gains: number;
  /** Fortune for this encounter only. */
  bonus: number;
  total: number;
}

export interface StatTable {
  rows: StatRow[];
  /** Operational read-outs for the closed modal — the same numbers, and the
   *  same units, as the matching row totals. */
  resolve: number; // the planet's Resolve
  fortune: number;
  afflict: number;
  testify: number;
}

/** The study table shows each stat in the same units the resolver uses. */
export function deriveStatTable(p: PlanetPlacement): StatTable {
  const eff = getEffectiveStatsFromPlacement(p);
  const rows = STAT_KEYS.map((key): StatRow => ({
    key,
    label: STAT_LABEL[key],
    core: p.base[key],
    placement: p.buffs[key],
    gains: p.gains?.[key] ?? 0,
    bonus: fortuneBonus(p, key),
    total: eff[key],
  }));
  return {
    rows,
    resolve: eff.resolve,
    fortune: eff.luck,
    afflict: eff.affliction,
    testify: eff.testimony,
  };
}

/** The amount sent through the target's chart before any Health limits. */
export function directAmount(stats: PlanetStats, valence: Polarity): number {
  return Math.max(0, valence === "Testimony" ? stats.testimony : stats.affliction);
}

export function computeDirectExchange(
  playerValence: Polarity,
  opponentValence: Polarity,
  playerStats: PlanetStats,
  opponentStats: PlanetStats,
) {
  return {
    playerToOpponent: directAmount(playerStats, playerValence),
    opponentToPlayer: directAmount(opponentStats, opponentValence),
  };
}
