import type { PlanetName } from "@/game/types";

// Note: style/*.css restates some of these hexes (CSS can't import TS
// constants). If palette iteration starts crossing that boundary, migrate the
// CSS to :root custom properties referencing these values once.
export const NEUTRAL = {
  void: "#0B0A0F",
  smoke: "#2A2730",
  bone: "#E8E2D4",
  mist: "#9A95A0",
  gold: "#C9A96A",   // chart ring + tick accent
  goldHi: "#FFD24A", // ceremonial spiral / inspect ring
  char: "#3B2F2F",   // combusted planet disc — burnt-out, off the live palette
} as const;

/**
 * Saturated, alchemical planetary palette per Claude Design v2.
 * The hue family per planet is meant to compose into an af Klint rainbow corona
 * when seven planets are inscribed in one chart wheel.
 */
export const PLANET_PRIMARY: Record<PlanetName, string> = {
  Sun: "#FFD24A",
  Moon: "#B0C4DE",
  Mercury: "#9EC9A8",
  Venus: "#E8A0BF",
  Mars: "#E04A3F",
  Jupiter: "#5878C8",
  Saturn: "#8A6FA0",
};

export const PLANET_SECONDARY: Record<PlanetName, string> = {
  Sun: "#FFF5CC",
  Moon: "#E0EAF5",
  Mercury: "#D4E8C7",
  Venus: "#F5C9D8",
  Mars: "#FF8E5A",
  Jupiter: "#9EB6E8",
  Saturn: "#C5A8D8",
};

/** Aspect-line colors: green for harmonious, red for tense (astrological
 *  convention). The heal/harm valence uses amber/violet so the two read apart. */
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

/** Action valence colors — afflict (amber) / testify (violet). Kept off the
 *  aspect red/green. Shared by the action buttons, the opponent's precommitted-
 *  verb label, the Resolve arc's projection, and the two verbs named in
 *  prose (TermText). */
export const VALENCE_COLOR = {
  Affliction: "#E8913A",
  Testimony: "#9D86D9",
} as const;

/** Rejected: a brightened pair for the projection diff on a Resolve arc,
 *  by analogy with `ASPECT_HEAD_COLOR` above. It reads backwards there. The
 *  aspect head is brightened against a *dim* static web, but the diff abuts the
 *  bone remaining span, which is the brightest mark on the wheel — so lifting
 *  its lightness moved it toward what it has to separate from. Measured in L*
 *  against bone: the brightened amber landed 4.6 away, the base amber 14.6, and
 *  the ember that never needed fixing sits at 21.5. The diff separates by being
 *  darker than bone, which the base pair already is. */

/** Combust warning — combustion is on the table for this planet this turn —
 *  and the combustion itself: the flash and rings when it happens.
 *  A luminant ember red: its own channel, kept off the valence amber (harm in
 *  flight), the luminant aspect red (edge language), and Mars vermillion
 *  (identity), which weight and kind separate it from besides.
 *
 *  Luminance is the constraint, not saturation. The mark rides the Resolve
 *  arc, whose whole vocabulary is bright = still yours, dark = already spent —
 *  so a dark ember (this was #B03636) reads as *more spent*, receding into the
 *  track exactly where it should alarm. It has to sit in the same value band as
 *  the amber and violet it escalates from (L* ~60-68), never below them. */
export const COMBUST_WARNING = "#FF5C33";
