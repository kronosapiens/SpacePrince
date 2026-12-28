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

const FRESCO_AT = 50;
const EARTH_AIR_AT = 60;
/** 0–100. At 0 each color is its King-scale swatch. */
export const PASTEL_SOFTNESS = FRESCO_AT;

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

/** Planetary paths in Liber 777, Table I, column XV: the Golden Dawn's King
 *  scale (docs/research/astrology/kabbalah-hermetic-notes.md, "Colors"). */
export const PLANET_PRIMARY: Record<PlanetName, string> = {
  Sun:     pastel("#FF963C", FRESCO_AT, 0.804, 0.079, 63),
  Moon:    pastel("#478FFF", FRESCO_AT, 0.770, 0.078, 252),
  Mercury: pastel("#FFE24C", FRESCO_AT, 0.884, 0.089, 98),
  Venus:   pastel("#28C787", FRESCO_AT, 0.772, 0.059, 145),
  Mars:    pastel("#F24A41", FRESCO_AT, 0.713, 0.112, 23),
  Jupiter: pastel("#B276F4", FRESCO_AT, 0.752, 0.083, 308),
  Saturn:  pastel("#736DD1", FRESCO_AT, 0.657, 0.074, 280),
};

export const PLANET_SECONDARY = Object.fromEntries(
  Object.entries(PLANET_PRIMARY).map(([planet, color]) => [planet, `color-mix(in srgb, ${color} 56%, white)`]),
) as Record<PlanetName, string>;

// Apricot and sky share lightness and chroma at opposite OKLCH hues.
const ACTION_TONE = [0.782, 0.108] as const;
const APRICOT_HUE = 51;
export const ELEMENT_COLOR: Record<ElementType, string> = {
  Fire:  pastel("#FF633C", FRESCO_AT, ...ACTION_TONE, APRICOT_HUE),
  Water: pastel("#436DE1", FRESCO_AT, ...ACTION_TONE, APRICOT_HUE + 180),
  Air:   pastel("#FFF1A0", EARTH_AIR_AT, 0.932, 0.083),
  Earth: pastel("#94A257", EARTH_AIR_AT, 0.703, 0.087), // Olive quarter of Earth (32 bis).
};

export const LIGHT_COLOR = NEUTRAL.gold;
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
