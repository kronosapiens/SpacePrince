import { Fragment, type ReactNode } from "react";
import type { PlanetName } from "@/game/types";
import { PLANET_PRIMARY, VALENCE_COLOR } from "@/svg/palette";

/** Named quantities keep their prose capitals; aspect and combust take the
 *  gold accent regardless of capitalization. */
const NAMED_TERMS = new Set(["Health", "Fortune", "Light"]);
const MECHANIC_TERM_RE = /^(?:aspects?|combust(?:ed)?)$/i;
/** Every form of the two actions, in any case, takes its action colour, as on
 *  the action buttons, in place of the gold the other terms share. */
const DAMAGE_RE = /^damag(?:e[sd]?|ing)$/i;
const HEAL_RE = /^heal(?:s|ed|ing)?$/i;

/** `{name}` slots a template leaves for a caller's value. */
const VAR_RE = /\{(\w+)\}/;
/** `**…**` marks a run of free emphasis (the mint framing's register). */
const BOLD_RE = /\*\*(.+?)\*\*/;

/** Renders prose with the named terms wrapped in the `.term` accent (gold,
 *  or the verb's own colour), `**…**` runs in `<strong>`, and any `{name}` placeholder replaced by
 *  `vars[name]`. Mechanical, so copy stays plain strings and can't drift out
 *  of compliance. */
export function TermText({ text, vars }: { text: string; vars?: Record<string, ReactNode> }): ReactNode {
  // Placeholders first: a filled value is already a node, so only the prose
  // runs around it go through the markup passes.
  return text.split(VAR_RE).map((part, i) => (
    <Fragment key={i}>{i % 2 === 1 ? vars?.[part] : emphasis(part)}</Fragment>
  ));
}

/** A planet's name in its own colour — the other accented run in guide copy. */
export function planetName(planet: PlanetName): ReactNode {
  return <span style={{ color: PLANET_PRIMARY[planet] }}>{planet}</span>;
}

function emphasis(text: string): ReactNode {
  return text.split(BOLD_RE).map((part, i) =>
    i % 2 === 1 ? <strong key={i}>{accentTerms(part)}</strong> : <Fragment key={i}>{accentTerms(part)}</Fragment>,
  );
}

function accentTerms(text: string): ReactNode {
  return text.split(/\b/).map((part, i) => {
    const color = DAMAGE_RE.test(part) ? VALENCE_COLOR.Affliction : HEAL_RE.test(part) ? VALENCE_COLOR.Testimony : undefined;
    return color || NAMED_TERMS.has(part) || MECHANIC_TERM_RE.test(part) ? (
      <span key={i} className="term" style={color ? { color } : undefined}>{part}</span>
    ) : (
      part
    );
  });
}
