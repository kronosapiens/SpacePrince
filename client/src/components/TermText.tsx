import { Fragment, type ReactNode } from "react";
import { HEALTH, signedValue, STAT_LABEL, UNIT_LABEL, type Change } from "@/copy/interface";
import { statElement } from "@/game/data";
import { STAT_KEYS } from "@/game/relational";
import type { ElementType, PlanetName } from "@/game/types";
import { ELEMENT_COLOR, HEALTH_COLOR, LIGHT_COLOR, PLANET_PRIMARY, VALENCE_COLOR } from "@/svg/palette";

const statElements = new Map(STAT_KEYS.map(key => [STAT_LABEL[key], statElement(key)]));

type Mark = ElementType | "arc";
const markColor = (mark: Mark) => mark === "arc" ? HEALTH_COLOR : ELEMENT_COLOR[mark];

function StatLabel({ name, mark }: { name: string; mark: Mark }) {
  const down = mark === "Water" || mark === "Earth";
  const color = markColor(mark);
  return (
    <span className="stat-label" title={name} style={{ color }}>
      <svg viewBox="0 0 36 32" fill="none" stroke={color} strokeWidth="2.7" aria-hidden="true">
        {mark === "arc" ? (
          <>
            <circle cx="18" cy="16" r="6" fill={color} stroke="none" />
            <path d="M18 30 A14 14 0 1 1 30.12 9" strokeLinecap="round" />
          </>
        ) : (
          <g transform={down ? "rotate(180 18 16)" : undefined}>
            <path d="M18 3 L33 29 H3 Z" />
            {(mark === "Air" || mark === "Earth") && <path d="M1 16 H35" />}
          </g>
        )}
      </svg>
      <span>{name}</span>
    </span>
  );
}

/** Keep the sign, quantity and unit together, even when only the glyph is visible. */
export function Amount({ unit, value }: Change) {
  const name = UNIT_LABEL[unit];
  const mark = unit === "light" ? null : unit === "health" ? "arc" : statElement(unit);
  return (
    <span className={mark ? "amount" : "amount light-text"} style={{ color: mark ? markColor(mark) : LIGHT_COLOR }}>
      {signedValue(value)} {mark ? <StatLabel name={name} mark={mark} /> : name}
    </span>
  );
}

/** The remaining verb forms take the corresponding action button's colour. */
const DAMAGE_RE = /^damag(?:e[sd]?|ing)$/i;
const HEAL_RE = /^heal(?:s|ed|ing)?$/i;

/** `{name}` slots a template leaves for a caller's value. */
const VAR_RE = /\{(\w+)\}/;
/** `**…**` marks a run of free emphasis (the mint framing's register). */
const BOLD_RE = /\*\*(.+?)\*\*/;

export type PlanetRenderer = typeof planetName;

/** Marks stats and named terms in plain copy, with `**…**` for emphasis and
 *  `{name}` slots for caller-supplied values. */
export function TermText({ text, vars, renderPlanet = planetName }: {
  text: string;
  vars?: Record<string, ReactNode>;
  renderPlanet?: PlanetRenderer;
}): ReactNode {
  // Placeholders first: a filled value is already a node, so only the prose
  // runs around it go through the markup passes.
  return text.split(VAR_RE).map((part, i) => (
    <Fragment key={i}>{i % 2 === 1 ? vars?.[part] : emphasis(part, renderPlanet)}</Fragment>
  ));
}

/** Use the chart colour for planet names in prose and labels. */
export function planetName(planet: PlanetName): ReactNode {
  return <span style={{ color: PLANET_PRIMARY[planet] }}>{planet}</span>;
}

function emphasis(text: string, renderPlanet: PlanetRenderer): ReactNode {
  return text.split(BOLD_RE).map((part, i) => {
    const content = accentTerms(part, renderPlanet);
    return i % 2 === 1 ? <strong key={i}>{content}</strong> : <Fragment key={i}>{content}</Fragment>;
  });
}

/** Keep a Light quantity together when it appears in prose. */
const WORD_RE = new RegExp(`\\b(\\d+ ${UNIT_LABEL.light}|\\w+)\\b`);

function accentTerms(text: string, renderPlanet: PlanetRenderer): ReactNode {
  return text.split(WORD_RE).map((part, i) => {
    if (Object.hasOwn(PLANET_PRIMARY, part)) {
      return <Fragment key={i}>{renderPlanet(part as PlanetName)}</Fragment>;
    }
    const mark = part === HEALTH ? "arc" : statElements.get(part);
    if (mark) return <StatLabel key={i} name={part} mark={mark} />;
    if (part === UNIT_LABEL.light || part.endsWith(` ${UNIT_LABEL.light}`)) {
      return <span key={i} className="term light-text" style={{ color: LIGHT_COLOR }}>{part}</span>;
    }
    const color = DAMAGE_RE.test(part) ? VALENCE_COLOR.Affliction
      : HEAL_RE.test(part) ? VALENCE_COLOR.Testimony : undefined;
    return color ? <span key={i} className="term" style={{ color }}>{part}</span> : part;
  });
}
