import { HOUSES } from "@/data/houses";
import {
  ELEMENT_BUFFS,
  EXALTATIONS,
  IN_SECT_LUCK_BONUS,
  MODALITY_BUFFS,
  PLANETS,
  PLANET_BASE_STATS,
  PLANET_SECT,
  RULERSHIP,
  SIGNS,
  SIGN_ELEMENT,
  SIGN_MODALITY,
} from "./data";
import { computeBirthChart } from "@/astronomy/compute";
import { mulberry32, randomSeed } from "./rng";
import type {
  Chart,
  Dignity,
  PlanetBaseStats,
  PlanetName,
  PlanetPlacement,
  PlanetStats,
  Run,
  SignName,
} from "./types";

/** The chart's ruler — the planet ruling its Ascendant sign. */
export function chartRuler(chart: Chart): PlanetName {
  return RULERSHIP[chart.ascendantSign];
}

/** The sign a house holds under whole-sign houses: house 1 is the Ascendant's sign. */
export function houseSign(chart: Chart, house: number): SignName {
  return SIGNS[(SIGNS.indexOf(chart.ascendantSign) + house - 1) % 12]!;
}

export function houseForSign(chart: Chart, sign: SignName) {
  return HOUSES.find(({ num }) => houseSign(chart, num) === sign)!;
}

export function houseRuler(chart: Chart, house: number): PlanetName {
  return RULERSHIP[houseSign(chart, house)];
}

/** Set both run gains and encounter Fortune from current state so reusing
 *  a chart never stacks the bonus or carries it past the encounter. */
export function runChart(chart: Chart, run: { gains: Run["gains"]; encounter?: Run["encounter"] }): Chart {
  const planets = {} as Chart["planets"];
  const { gains, encounter } = run;
  for (const p of PLANETS) {
    planets[p] = {
      ...chart.planets[p],
      gains: gains[p],
      fortunate: encounter?.kind === "relational" && encounter.fortunate?.includes(p) ? encounter.kind : undefined,
    };
  }
  return { ...chart, planets };
}

export function blankGains(): Record<PlanetName, PlanetStats> {
  const out = {} as Record<PlanetName, PlanetStats>;
  for (const p of PLANETS) out[p] = { affliction: 0, testimony: 0, resolve: 0, luck: 0 };
  return out;
}

export function getDignity(planet: PlanetName, sign: SignName): Dignity {
  if (RULERSHIP[sign] === planet) return "Domicile";
  const exalted = EXALTATIONS[planet];
  if (exalted && exalted === sign) return "Exaltation";
  const opposite = oppositeSign(sign);
  if (RULERSHIP[opposite] === planet) return "Detriment";
  if (exalted && oppositeSign(exalted) === sign) return "Fall";
  return "Neutral";
}

function oppositeSign(s: SignName): SignName {
  const idx = SIGNS.indexOf(s);
  return SIGNS[(idx + 6) % 12]!;
}

function addStats(a: PlanetBaseStats, b: PlanetBaseStats): PlanetBaseStats {
  return {
    affliction: a.affliction + b.affliction,
    testimony: a.testimony + b.testimony,
    resolve: a.resolve + b.resolve,
    luck: a.luck + b.luck,
  };
}

function deriveBaseStats(planet: PlanetName): PlanetBaseStats {
  const base = PLANET_BASE_STATS[planet];
  return {
    affliction: base.affliction * 12,
    testimony: base.testimony * 12,
    resolve: base.resolve * 12,
    luck: base.luck * 12,
  };
}

/** Rebuild cached stats from placements when loading saved charts.
 *  Sect luck depends on longitude, so retain its saved contribution. */
export function refreshChartStats(chart: Chart): Chart {
  const planets = {} as Chart["planets"];
  for (const planet of PLANETS) {
    const placement = chart.planets[planet];
    planets[planet] = {
      ...placement,
      base: deriveBaseStats(planet),
      buffs: {
        ...addStats(ELEMENT_BUFFS[placement.element], MODALITY_BUFFS[placement.modality]),
        luck: placement.buffs.luck,
      },
    };
  }
  return { ...chart, planets };
}

function normalizeLongitude(value: number): number {
  const n = value % 360;
  return n < 0 ? n + 360 : n;
}

function resolvePlanetSect(planet: PlanetName, longitude: number, sunLong: number): "Day" | "Night" {
  const base = PLANET_SECT[planet];
  if (base !== "Flexible") return base;
  const delta = normalizeLongitude(longitude - sunLong);
  return delta > 180 ? "Day" : "Night";
}

/** Saved charts retain the sect bonus, including Mercury's, but omit longitudes. */
export function isInSect({ buffs, element, modality }: PlanetPlacement): boolean {
  return buffs.luck > ELEMENT_BUFFS[element].luck + MODALITY_BUFFS[modality].luck;
}

export function signFromLongitude(longitude: number): SignName {
  const idx = Math.floor(normalizeLongitude(longitude) / 30) % 12;
  return SIGNS[idx]!;
}

export interface DerivePlacementsInput {
  longitudes: Record<PlanetName, number>;
  ascendantLongitude: number;
  isDiurnal: boolean;
}

export function derivePlacements({
  longitudes,
  ascendantLongitude,
  isDiurnal,
}: DerivePlacementsInput): {
  planets: Record<PlanetName, PlanetPlacement>;
  ascendantSign: SignName;
} {
  const sunLong = longitudes.Sun;
  const chartSect = isDiurnal ? "Day" : "Night";
  const planets = {} as Record<PlanetName, PlanetPlacement>;

  for (const planet of PLANETS) {
    const longitude = normalizeLongitude(longitudes[planet]);
    const sign = signFromLongitude(longitude);
    const element = SIGN_ELEMENT[sign];
    const modality = SIGN_MODALITY[sign];
    const base = deriveBaseStats(planet);
    const buffs = addStats(ELEMENT_BUFFS[element], MODALITY_BUFFS[modality]);
    const planetSect = resolvePlanetSect(planet, longitude, sunLong);
    if (planetSect === chartSect) buffs.luck += IN_SECT_LUCK_BONUS;
    const dignity = getDignity(planet, sign);
    planets[planet] = {
      planet,
      sign,
      element,
      modality,
      base,
      buffs,
      dignity,
    };
  }

  const ascendantSign = signFromLongitude(ascendantLongitude);
  return { planets, ascendantSign };
}

// A real ephemeris chart computed from a seeded random birth moment and place.
// The skies span ~200 years so slow planets (Jupiter, Saturn) land in varied signs.
const SEED_EPOCH_MS = Date.UTC(1900, 0, 1);
const SEED_SPAN_DAYS = 200 * 365;

// Node evaluations replay each map with several strategies. Reuse only the
// ephemeris result, since each encounter adds its own gains to the placements.
const births = import.meta.env?.SSR ? new Map<number, DerivePlacementsInput>() : undefined;

/**
 * Opponent NPC, dev, and preview charts. Same generator as a player's Prince
 * (`computeBirthChart`) — a real chart for a deterministic-random birth, not
 * fabricated longitudes. The seed fixes the birth, so the chart is reproducible.
 */
export function seededChart(seed = randomSeed(), name = "Prince"): Chart {
  const rng = mulberry32(seed);
  const dayOffset = Math.floor(rng() * SEED_SPAN_DAYS);
  const secondOffset = Math.floor(rng() * 86_400);
  const iso = new Date(SEED_EPOCH_MS + dayOffset * 86_400_000 + secondOffset * 1000).toISOString();
  const latitude = (rng() * 2 - 1) * 66;
  const longitude = (rng() * 2 - 1) * 180;

  let birth = births?.get(seed);
  if (!birth) {
    birth = computeBirthChart(iso, latitude, longitude);
    if (births?.size === 1024) births.clear();
    births?.set(seed, birth);
  }
  const { planets, ascendantSign } = derivePlacements(birth);
  return {
    id: `chart_${seed}`,
    name,
    isDiurnal: birth.isDiurnal,
    ascendantSign,
    ascendantLongitude: birth.ascendantLongitude,
    planets,
  };
}

export function blankSideState() {
  const out = {} as Record<PlanetName, { tension: number }>;
  for (const p of PLANETS) out[p] = { tension: 0 };
  return out;
}

export function cloneSideState<T extends Record<PlanetName, { tension: number }>>(s: T): T {
  const out = {} as T;
  for (const p of PLANETS) {
    (out as any)[p] = { ...s[p] };
  }
  return out;
}
