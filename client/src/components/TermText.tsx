import { Fragment, type ReactNode } from "react";
import { STAT_LABEL } from "@/copy/interface";
import { ELEMENT_BUFFS } from "@/game/data";
import { STAT_KEYS } from "@/game/relational";
import type { ElementType, PlanetName } from "@/game/types";
import { ELEMENT_COLOR, PLANET_PRIMARY, VALENCE_COLOR } from "@/svg/palette";

/** Each element raises one stat. Use the same association in the chart and prose. */
const elements = Object.keys(ELEMENT_BUFFS) as ElementType[];
const statElements = new Map(STAT_KEYS.map((key) =>
  [STAT_LABEL[key], elements.find((element) => ELEMENT_BUFFS[element][key])],
));

function StatLabel({ name, element }: { name: string; element: ElementType }) {
  const down = element === "Water" || element === "Earth";
  return (
    <span className="stat-label" title={name}>
      <svg viewBox="0 0 36 32" fill="none" stroke={ELEMENT_COLOR[element]} strokeWidth="2.7" aria-hidden="true">
        <g transform={down ? "rotate(180 18 16)" : undefined}>
          <path d="M18 3 L33 29 H3 Z" />
          {(element === "Air" || element === "Earth") && <path d="M1 16 H35" />}
        </g>
      </svg>
      <span>{name}</span>
    </span>
  );
}

/** Named quantities keep their capitals. Aspect takes gold in any case. */
const NAMED_TERMS = new Set(["Health", "Light"]);
const ASPECT_RE = /^aspects?$/i;
/** The remaining verb forms take the corresponding action button's colour. */
const DAMAGE_RE = /^damag(?:e[sd]?|ing)$/i;
const HEAL_RE = /^heal(?:s|ed|ing)?$/i;

/** `{name}` slots a template leaves for a caller's value. */
const VAR_RE = /\{(\w+)\}/;
/** `**…**` marks a run of free emphasis (the mint framing's register). */
const BOLD_RE = /\*\*(.+?)\*\*/;

/** Marks stats and named terms in plain copy, with `**…**` for emphasis and
 *  `{name}` slots for caller-supplied values. */
export function TermText({ text, vars }: { text: string; vars?: Record<string, ReactNode> }): ReactNode {
  // Placeholders first: a filled value is already a node, so only the prose
  // runs around it go through the markup passes.
  return text.split(VAR_RE).map((part, i) => (
    <Fragment key={i}>{i % 2 === 1 ? vars?.[part] : emphasis(part)}</Fragment>
  ));
}

/** Use the chart colour for planet names in prose and labels. */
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
    if (Object.hasOwn(PLANET_PRIMARY, part)) {
      return <Fragment key={i}>{planetName(part as PlanetName)}</Fragment>;
    }
    const element = statElements.get(part);
    if (element) return <StatLabel key={i} name={part} element={element} />;
    const color = DAMAGE_RE.test(part) ? VALENCE_COLOR.Affliction : HEAL_RE.test(part) ? VALENCE_COLOR.Testimony : undefined;
    return color || NAMED_TERMS.has(part) || ASPECT_RE.test(part) ? (
      <span key={i} className="term" style={color ? { color } : undefined}>{part}</span>
    ) : (
      part
    );
  });
}
