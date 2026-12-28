import {
  clip, OKLCH_to_XYZ_D50, sRGB_to_XYZ_D50, XYZ_D50_to_OKLCH, XYZ_D50_to_sRGB,
} from "@csstools/color-helpers";
import type { ElementType, PlanetName } from "@/game/types";

export const NEUTRAL = {
  void: "#0B0A0F",
  smoke: "#2A2730",
  bone: "#E8E2D4",
  mist: "#9A95A0",
  gold: "#C9A96A",   // chart ring + tick accent
  goldHi: "#FFD24A", // ceremonial spiral / inspect ring
  char: "#3B2F2F",   // combusted planet disc — burnt-out, off the live palette
} as const;

/** 0–100 on the pastel study's scale. At 0 each color is its King-scale swatch. */
export const PASTEL_SOFTNESS = 50;

/** Hold hue fixed in OKLCH. Each swatch has its own lightness and chroma
 *  target at 60, then all fade toward the same pale ground through 100. */
function pastel(hex: string, lightness: number, chroma: number): string {
  const channel = (i: number) => parseInt(hex.slice(i, i + 2), 16) / 255;
  const [l, c, h] = XYZ_D50_to_OKLCH(sRGB_to_XYZ_D50([channel(1), channel(3), channel(5)]));
  const target = 60;
  const t = Math.min(PASTEL_SOFTNESS / target, 1);
  const fade = Math.max(0, PASTEL_SOFTNESS - target) / (100 - target);
  const rgb = XYZ_D50_to_sRGB(OKLCH_to_XYZ_D50([
    l + (lightness - l) * t + (0.955 - lightness) * 0.416 * fade,
    c + (chroma - c) * t - chroma * 0.4 * fade,
    h,
  ]));
  return "#" + clip(rgb).map(v => Math.round(v * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
}

/** Planetary paths in Liber 777, Table I, column XV. */
export const PLANET_PRIMARY: Record<PlanetName, string> = {
  Sun:     pastel("#FF963C", 0.819, 0.116),
  Moon:    pastel("#478FFF", 0.796, 0.092),
  Mercury: pastel("#FFE24C", 0.900, 0.117),
  Venus:   pastel("#28C787", 0.805, 0.096),
  Mars:    pastel("#F24A41", 0.714, 0.146),
  Jupiter: pastel("#B276F4", 0.745, 0.106),
  Saturn:  pastel("#736DD1", 0.636, 0.096),
};

export const PLANET_SECONDARY = Object.fromEntries(
  Object.entries(PLANET_PRIMARY).map(([planet, color]) => [planet, `color-mix(in srgb, ${color} 56%, white)`]),
) as Record<PlanetName, string>;

export const ELEMENT_COLOR: Record<ElementType, string> = {
  Fire:  pastel("#FF633C", 0.744, 0.139),
  Water: pastel("#436DE1", 0.706, 0.125),
  Air:   pastel("#FFF1A0", 0.932, 0.083),
  Earth: pastel("#94A257", 0.703, 0.087), // Olive quarter of Earth (32 bis).
};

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
