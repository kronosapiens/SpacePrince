import {
  clip, OKLCH_to_XYZ_D50, sRGB_to_XYZ_D50, XYZ_D50_to_OKLCH, XYZ_D50_to_sRGB,
} from "@csstools/color-helpers";
import { statElement } from "@/game/data";
import type { ElementType, PlanetName } from "@/game/types";

export const NEUTRAL = {
  void: "#0B0A0F",
  smoke: "#2A2730",
  bone: "#E8E2D4",
  mist: "#9A95A0",
  gold: "#F4D392",   // pale gold
  char: "#3B2F2F",   // combusted planet disc — burnt-out, off the live palette
} as const;

const ADJUSTED_AT = 50;
const EARTH_AIR_AT = 60;
/** 0–100. At 0 planets use Queen-scale swatches and elements use King-scale swatches. */
export const PASTEL_SOFTNESS = ADJUSTED_AT;

/** Interpolate to the chosen OKLCH swatch, then fade toward a pale ground. */
function pastel(hex: string, target: number, lightness: number, chroma: number, hue?: number): string {
  const channel = (i: number) => parseInt(hex.slice(i, i + 2), 16) / 255;
  const [l, c, h] = XYZ_D50_to_OKLCH(sRGB_to_XYZ_D50([channel(1), channel(3), channel(5)]));
  const t = Math.min(PASTEL_SOFTNESS / target, 1);
  const fade = Math.max(0, PASTEL_SOFTNESS - target) / (100 - target);
  const rgb = XYZ_D50_to_sRGB(OKLCH_to_XYZ_D50([
    l + (lightness - l) * t + (0.955 - lightness) * 0.416 * fade,
    c + (chroma - c) * t - chroma * 0.4 * fade,
    h + ((hue ?? h) - h) * t,
  ]));
  return "#" + clip(rgb).map(v => Math.round(v * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
}

/** Planetary paths in Liber 777, Table I, column XVI (Queen scale).
 *  Saturn's black disc takes a pewter accent so its marks stay visible on Void. */
export const PLANET_PRIMARY: Record<PlanetName, string> = {
  Sun:     pastel("#FFD149", ADJUSTED_AT, 0.810, 0.131, 85),
  Moon:    pastel("#D8DDE7", ADJUSTED_AT, 0.818, 0.016, 265),
  Mercury: pastel("#BB7EDF", ADJUSTED_AT, 0.722, 0.115, 310),
  Venus:   pastel("#7ECDF6", ADJUSTED_AT, 0.823, 0.082, 227),
  Mars:    pastel("#ED444B", ADJUSTED_AT, 0.697, 0.140, 19),
  Jupiter: pastel("#528CEC", ADJUSTED_AT, 0.650, 0.131, 263),
  Saturn:  "#B2B2C4",
};

export const PLANET_DISC = { ...PLANET_PRIMARY, Saturn: "#09090D" };

export const PLANET_SECONDARY = Object.fromEntries(
  Object.entries(PLANET_PRIMARY).map(([planet, color]) => [
    planet, planet === "Saturn" ? color : `color-mix(in srgb, ${color} 56%, white)`,
  ]),
) as Record<PlanetName, string>;

export const ELEMENT_COLOR: Record<ElementType, string> = {
  Fire:  pastel("#FF633C", ADJUSTED_AT, 0.782, 0.108, 51),
  Water: pastel("#436DE1", ADJUSTED_AT, 0.710, 0.154, 280),
  Air:   pastel("#FFF1A0", EARTH_AIR_AT, 0.932, 0.083),
  Earth: pastel("#94A257", EARTH_AIR_AT, 0.703, 0.087), // Olive quarter of Earth (32 bis).
};

export const LIGHT_COLOR = NEUTRAL.gold;
export const STAR_CORE = "#FFF8E8";
export const HEALTH_COLOR = "#EAF0FE"; // Silver
export const FORTUNE_COLOR = ELEMENT_COLOR[statElement("luck")];

export const VALENCE_COLOR = {
  Affliction: ELEMENT_COLOR.Fire,
  Testimony: ELEMENT_COLOR.Water,
} as const;

/** Aspect-line colors: green for harmonious, red for tense. */
export const ASPECT_COLOR = {
  harmony: "#8FBC8F", // trine, sextile, conjunction
  tension: "#E15555", // square, opposition — luminant red, not deep-saturated, so
                      // thin lines survive video chroma subsampling (a dark red artifacts)
} as const;

/** Brightened harmony/tension tints for the propagation pulse's traveling
 *  head (PropagationLine) — pops out of the dim static web while keeping the
 *  aspect's mood family. */
export const ASPECT_HEAD_COLOR = {
  harmony: "#E4FAD6",
  tension: "#FFA89C",
} as const;

/** Combustion warning, flash and rings. A dark warning on the Health arc
 *  looks like Health already lost, so keep the ember bright. */
export const COMBUST_WARNING = "#FF5C33";
