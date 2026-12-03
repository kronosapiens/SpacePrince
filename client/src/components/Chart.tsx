import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from "react";
import { PLANETS, SIGNS } from "@/game/data";
import { getAspects } from "@/game/aspects";
import { houseSign } from "@/game/chart";
import { isCombusted } from "@/game/combust";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { HOUSES } from "@/data/houses";
import {
  PlanetStatsPanel,
  PLANET_STATS_PANEL_W,
  panelHeightFor,
  type PlanetStatsActions,
} from "@/components/PlanetStatsPanel";
import type { NecessityAnimationPresentation } from "@/components/useNecessityAnimation";
import { PropagationLine } from "@/components/PropagationLine";
import { useMobileLayout } from "@/components/useMobileLayout";
import { SvgRotation } from "@/components/SvgRotation";
import { playFocusSound, playHoverSound } from "@/audio/interaction";
import {
  RESOLVE_ARC_ANCHOR_DEG, RESOLVE_ARC_R,
  CHART_CENTER, CHART_VIEWBOX,
  ACTIVE_HALO_R, CORONA_INNER_R, INCOMING_RING_PITCH,
  INNER_RING_R, INTERACTION_RING_R, INVITE_HALO_R, OUTER_RING_R,
  PLANET_R_ACTIVE, PLANET_R_REST, MOBILE_PLANET_HIT_R, MOBILE_PLANET_HIT_GAP,
  SIGN_LABEL_R, TICK_INNER_R, TICK_OUTER_R,
} from "@/svg/viewbox";
import { PLANET_GLYPH, SIGN_GLYPH } from "@/svg/glyphs";
import { ASPECT_COLOR, COMBUST_WARNING, NEUTRAL, PLANET_PRIMARY, PLANET_SECONDARY, VALENCE_COLOR } from "@/svg/palette";
import { CHART_STYLE } from "@/svg/chart-style";
import { hexagramPoints } from "@/svg/geometry";
import { timings } from "@/svg/timings";
import { useTuning, type ChartTuning } from "@/svg/tuning";
import type {
  AspectConnection,
  NecessityEntry,
  Chart as ChartType,
  PlanetName,
  PlanetPlacement,
  Polarity,
  SignName,
} from "@/game/types";

const SIGN_LABELS: Record<SignName, string> = {
  Aries: "ARI", Taurus: "TAU", Gemini: "GEM", Cancer: "CAN",
  Leo: "LEO", Virgo: "VIR", Libra: "LIB", Scorpio: "SCO",
  Sagittarius: "SAG", Capricorn: "CAP", Aquarius: "AQU", Pisces: "PIS",
};

/** Planet placement inside a sign, per stack size. Each entry is
 *  [radius, angle-offset-deg] from the sign's mid-point.
 *
 *  Three rules generate every pattern.
 *
 *  One pitch. No two planets in the chart sit closer than 80 units apart. That
 *  is the interaction ring's real footprint plus a little: radius 36 with a
 *  3-unit stroke, both scaled by the breath's 1.05 peak, reaches 39.375, so two
 *  rings need 78.75 between centres. (viewbox.ts budgets 38.75 a planet, which
 *  counts the ring's radius at peak but not its stroke — that shortfall is why
 *  the tightest placements have always just touched.)
 *
 *  One rim. Every pattern's outermost planet sits at 335, so the band of planets
 *  reads as one ring whatever each sign happens to hold. 335 is the ceiling
 *  rather than a preference: 335 + 39.375 lands 5.6 short of the inner ring.
 *
 *  Two planets to an angular tier, at ±asin(pitch / 2r). A third on the same arc
 *  wants 27.8° of a 30° wedge and leaves nothing for the gap to the next sign —
 *  that is what used to drive five-in-a-sign into two next door hard enough to
 *  overlap their discs, so the cap is structural, not a tuned number.
 *
 *  Tiers fall at 335 / 255 / 175 / 95, one pitch apart, so radial neighbours are
 *  spaced like angular ones. Capacity is 2+2+2+1, which is exactly seven.
 *
 *  Shapes are regular wherever a regular shape exists: n=3 is equilateral, n=4 a
 *  rhombus of two equilateral triangles whose long diagonal is exactly 80√3.
 *  Both are solved for, not eyeballed, so their inner radii sit off the tier
 *  grid — and the offset and those radii are one relationship, so moving either
 *  means re-solving the other or the shape goes lopsided.
 *
 *  The offset also settles how neighbouring signs read. A wedge is 30° and a
 *  same-sign pair straddles its mid-point symmetrically, so an offset of `a`
 *  leaves `15 - a` to the next sign: the two distances swap at 7.5°, and past it
 *  a chart groups planets across a boundary more tightly than within one, which
 *  is backwards from what the chart exists to show. Every offset here is under
 *  that line, and no reachable pair of neighbouring signs inverts or collides. */
const CLUSTER_PATTERNS: Record<number, Array<[number, number]>> = {
  1: [[335, 0]],
  2: [[335, 6.86], [335, -6.86]],
  3: [[335, 6.86], [335, -6.86], [263.3, 0]],
  4: [[335, 0], [268.7, 8.56], [268.7, -8.56], [196.4, 0]],
  5: [[335, 6.86], [335, -6.86], [255, 9.02], [255, -9.02], [175, 0]],
  6: [[335, 6.86], [335, -6.86], [255, 9.02], [255, -9.02], [175, 13.21], [175, -13.21]],
  7: [[335, 6.86], [335, -6.86], [255, 9.02], [255, -9.02], [175, 13.21], [175, -13.21], [95, 0]],
};

/** Slow planets (Saturn) on the rim, fast personal planets (Moon) toward center. */
const SPEED_ORDER: PlanetName[] = ["Saturn", "Jupiter", "Mars", "Sun", "Venus", "Mercury", "Moon"];

interface PlanetPoint {
  planet: PlanetName;
  sign: SignName;
  cx: number;
  cy: number;
  glyphR: number;
  glyphRActive: number;
}

interface PlanetStatus {
  tension?: number;
}

export interface ProjectionChip {
  delta: number;
  polarity: Polarity;
  /** Narrative Resolve changes carry the resolver's final Resolve and tension. */
  resolve?: { resolve: number; tension: number };
}

export interface ProjectionChips {
  deltas: Partial<Record<PlanetName, ProjectionChip>>;
}

export interface ChartProps {
  chart: ChartType;
  opening?: NecessityAnimationPresentation;
  state?: Partial<Record<PlanetName, PlanetStatus>>;
  /** Planets the player has not yet revealed. Render as ghost (dashed outline, faded glyph). */
  unlockedPlanets?: PlanetName[];
  /** Inspected planet. Holds its ring and aspect emphasis. */
  selectedPlanet?: PlanetName | null;
  /** Always-active planet (e.g. opponent-of-the-turn). Pulses with full halo. */
  activePlanet?: PlanetName | null;
  /** Encountered house: its sign glows steadily in the house ruler's color. */
  activeHouse?: number;
  /** When true, every visible planet renders in active state (full halo + larger glyph).
   *  Used for ceremonial / hero stages like the Title screen. */
  allActive?: boolean;
  /** Hover preview state. */
  hoveredPlanet?: PlanetName | null;
  /** Show the af Klint color-field blooms behind each visible planet. Default true. */
  showColorField?: boolean;
  /** Show the sacred-geometry ground (hexagram + vesica). On by default; pass
   *  false to suppress it on a given chart. */
  showSubstrate?: boolean;
  /** Subtle aspect-graph: hairline at rest. */
  showAspects?: boolean;
  /** Hide the Resolve arc. For charts shown for their form rather than
   *  their state (such as the Title's sample charts); gameplay screens don't
   *  set it. */
  hideResolveArc?: boolean;
  scale?: number;
  side?: "self" | "other";
  onPlanetClick?: (p: PlanetName) => void;
  onPlanetHover?: (p: PlanetName | null) => void;
  /** When true, the player's tappable planets carry a quiet breathing ring
   *  inviting a choice — the relational decision phase. Off everywhere else. */
  inviteInteraction?: boolean;
  /** Explicit narrative targets; may include combusted planets for revival. */
  interactionPlanets?: ReadonlySet<PlanetName>;
  /** The verb determined for whichever planet is wearing the ring — the
   *  opponent's precommit, or the player's indicated choice. Colours the
   *  ring; without one it stays neutral. Only ever one planet at a time wears a
   *  steady ring, and an inviting planet has no verb yet, so a single value
   *  covers the chart. */
  ringVerb?: Polarity | null;
  style?: CSSProperties;
  className?: string;
  passive?: boolean;
  aspects?: AspectConnection[];
  projection?: ProjectionChips;
  /** Directed aspect keys (`Source->Target`) currently propagating. The
   *  pulse just brightens the existing aspect-line color; heal/harm signal
   *  lives on the arc and the planet's effect bloom. */
  activePropagationKeys?: ReadonlySet<string>;
  /** One-shot glow pulse for the action planet (player or opponent) on direct hit. */
  actionPulsePlanet?: PlanetName | null;
  /** Planets that took a hit this beat, mapped to the polarity received.
   *  Drives the glyph's in-place valence bloom (heal = testimony/violet,
   *  harm = affliction/amber). */
  effectPlanets?: ReadonlyMap<PlanetName, Polarity>;
  /** Planets combusting this beat — the glyph desaturates, ember rings and a
   *  flash spread from it, and the wheel shakes. */
  combustingPlanets?: ReadonlySet<PlanetName>;
  /** The verb and magnitude arriving at this chart, drawn at the centre. It sits
   *  there rather than on a planet because until the player commits, the blow
   *  has no target: `resolveTurn` lands it on whichever planet is sent, so
   *  "60 of testimony is coming" is a fact about the whole chart. */
  incoming?: { verb: Polarity; amount?: number } | null;
  /** Per-turn key — bumped each turn so animation classes replay reliably. */
  animationEpoch?: number;
  /** When set, render the planet stats panel inside the chart at the
   *  anti-centroid placement. The position is fixed per-chart (depends only
   *  on planet positions), so swapping which planet is inspected doesn't
   *  jump the panel around. */
  statsPanelPlanet?: PlanetName | null;
  /** When set, render the relational action fan-out under the stats panel. */
  statsPanelActions?: PlanetStatsActions;
  statsPanelEffect?: { verb: Polarity; value: number };
  /** Reserve the taller (action-row) panel height when placing, so the panel
   *  doesn't shift between hover (stats only) and select (stats + actions). */
  statsPanelReserveActions?: boolean;
  /** Study mode — the stats panel grows the gloss + stat derivation
   *  (docs/presentation/SCREENS.md §3.6.1). Reserves the taller study height. */
  statsPanelStudy?: boolean;
  /** Shows the study "i" toggle on the stats panel; called when it's tapped. */
  onToggleStudy?: () => void;
}

export function Chart(props: ChartProps) {
  const {
    chart,
    opening,
    state,
    unlockedPlanets,
    selectedPlanet,
    activePlanet,
    activeHouse,
    allActive = false,
    hoveredPlanet,
    showColorField = true,
    showSubstrate = true,
    showAspects = true,
    hideResolveArc = false,
    side,
    onPlanetClick,
    onPlanetHover,
    inviteInteraction = false,
    interactionPlanets,
    ringVerb,
    style,
    className,
    passive = false,
    aspects: aspectsProp,
    projection,
    activePropagationKeys,
    actionPulsePlanet,
    effectPlanets,
    combustingPlanets,
    incoming,
    animationEpoch,
    statsPanelPlanet,
    statsPanelActions,
    statsPanelEffect,
    statsPanelReserveActions,
    statsPanelStudy,
    onToggleStudy,
  } = props;

  const mobile = useMobileLayout();
  const pointerPlanet = useRef<PlanetName | null>(null);
  const focusPlanet = useRef<PlanetName | null>(null);
  const canPreview = !!onPlanetHover && !passive && !opening;
  useEffect(() => {
    pointerPlanet.current = null;
    focusPlanet.current = null;
  }, [canPreview]);

  // The wheel shakes once for each planet that starts combusting. A second
  // combust in the same chain restarts it, which a CSS class could not.
  const svgRef = useRef<SVGSVGElement>(null);
  const shaken = useRef<ReadonlySet<PlanetName>>(new Set());
  useEffect(() => {
    const previous = shaken.current;
    shaken.current = combustingPlanets ?? new Set();
    if (![...shaken.current].some((planet) => !previous.has(planet))) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const a = CHART_STYLE.combust.shake.amplitude;
    const offsets: [number, number][] = [[0, 0], [1, -0.5], [-0.8, 0.4], [0.6, 0.3], [-0.4, -0.2], [0.2, 0.1], [0, 0]];
    svgRef.current?.animate?.(
      { translate: offsets.map(([x, y]) => `${x * a}% ${y * a}%`) },
      { duration: timings().turn.combustShake },
    );
  }, [combustingPlanets]);

  const tuning = useTuning();
  const points = useMemo(() => buildPlanetPoints(chart, PLANET_R_REST), [chart]);
  // Place the panel in the emptiest interior wedge — the wheel's middle isn't
  // reliably clear (same-sign planets cluster toward the center). Reserve the
  // taller action height so the spot doesn't shift when buttons appear.
  // Placement reserves the *closed* height only — study mode anchors this box's
  // top and grows downward, so the location stays put when it opens.
  const panelHeight = panelHeightFor({ actions: !!statsPanelReserveActions });
  const reserveCenter = !!incoming || !!opening;
  const panelPlacement = useMemo(
    () => computePanelPlacement(points, panelHeight, reserveCenter),
    [points, panelHeight, reserveCenter],
  );
  const aspects = useMemo(() => aspectsProp ?? getAspects(chart), [chart, aspectsProp]);
  const pointMap = useMemo(() => {
    const m: Record<PlanetName, PlanetPoint> = {} as Record<PlanetName, PlanetPoint>;
    for (const p of points) m[p.planet] = p;
    return m;
  }, [points]);

  // allActive overrides unlock-gating: every planet renders in full state.
  const isUnlocked = (p: PlanetName) =>
    allActive || (unlockedPlanets ? unlockedPlanets.includes(p) : true);
  // Combustion is derived from tension against the placement's Resolve
  // (combust.ts) — no flag arrives in `state`.
  const planetCombusted = (p: PlanetName) => {
    const tension = state?.[p]?.tension;
    return tension != null && isCombusted(chart.planets[p], { tension });
  };

  // Color-field blooms — one radial gradient per visible non-combust planet.
  const fieldBlooms = showColorField && tuning.showGlow
    ? PLANETS.map((planet) => {
        if (!isUnlocked(planet)) return null;
        if (planetCombusted(planet)) return null;
        const pt = pointMap[planet];
        return (
          <circle key={`bloom-${planet}`} cx={pt.cx} cy={pt.cy} r={140} fill={`url(#v2-bloom-${planet})`} />
        );
    })
    : null;

  // Aspect lines, colored by source planet's harmony.
  const aspectLines = showAspects
    ? aspects.map((a) => {
        if (!isUnlocked(a.from) || !isUnlocked(a.to)) return null;
        // A combusted planet is dead — drop its aspect lines to others.
        if (planetCombusted(a.from) || planetCombusted(a.to)) return null;
        if (a.from > a.to) return null; // dedupe pairs (getAspects emits both directions)
        const from = pointMap[a.from];
        const to = pointMap[a.to];
        if (!from || !to) return null;
        // Aspect highlights only follow hover/select/active. Dimmed by default
        // even when allActive is true — keeps the resting Title chart calm.
        const isPropagating = !opening && (
          activePropagationKeys?.has(aspectKey(a.from, a.to)) ||
          activePropagationKeys?.has(aspectKey(a.to, a.from)));
        const isActive = !opening && (isPropagating ||
                         activePlanet === a.from || activePlanet === a.to ||
                         hoveredPlanet === a.from || hoveredPlanet === a.to ||
                         selectedPlanet === a.from || selectedPlanet === a.to);
        // Two orthogonal signals: aspect mood (harmony/tension) and effect
        // polarity (heal/harm). Aspects use the red/green of astrological
        // convention; polarity uses amber/violet — different hue families, so
        // the two channels don't fight.
        const isHarmony =
          a.aspect === "Trine" || a.aspect === "Sextile" || a.aspect === "Conjunction";
        const stroke = isHarmony ? ASPECT_COLOR.harmony : ASPECT_COLOR.tension;
        const opacity = CHART_STYLE.aspect.opacity;
        const sw = isActive ? CHART_STYLE.aspect.activeStroke : CHART_STYLE.aspect.restStroke;
        const dx = to.cx - from.cx;
        const dy = to.cy - from.cy;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        const ra = from.glyphR + 4;
        const rb = to.glyphR + 4;
        return (
          <line key={aspectKey(a.from, a.to)}
            data-guide={side ? `aspect-${side}-${a.from.toLowerCase()}-${a.to.toLowerCase()}` : undefined}
            x1={from.cx + ux * ra} y1={from.cy + uy * ra}
            x2={to.cx - ux * rb} y2={to.cy - uy * rb}
            stroke={stroke} strokeWidth={sw} strokeOpacity={opacity}
            strokeLinecap="round" />
        );
      })
    : null;

  const propagationLines = !opening && activePropagationKeys
    ? aspects.map((a) => {
        const key = aspectKey(a.from, a.to);
        if (!activePropagationKeys.has(key)) return null;
        if (!isUnlocked(a.from) || !isUnlocked(a.to)) return null;
        const from = pointMap[a.from];
        const to = pointMap[a.to];
        if (!from || !to) return null;
        return (
          <PropagationLine
            key={`prop-${key}`}
            fromX={from.cx}
            fromY={from.cy}
            toX={to.cx}
            toY={to.cy}
            fromPlanet={a.from}
            toPlanet={a.to}
            aspect={a.aspect}
            active
          />
        );
      })
    : null;

  const handleClick = onPlanetClick && !passive && !opening ? onPlanetClick : undefined;
  // A new hover or focus supplies the preview; leaving restores the other input.
  const handleHover = canPreview ? (planet: PlanetName | null) => {
    pointerPlanet.current = planet;
    onPlanetHover?.(planet ?? focusPlanet.current);
  } : undefined;
  const handleFocus = canPreview ? (planet: PlanetName | null) => {
    focusPlanet.current = planet;
    onPlanetHover?.(planet ?? pointerPlanet.current);
  } : undefined;

  // Sacred-geometry ground (static hexagram + vesica), shown by default.
  const substrate = showSubstrate ? renderSubstrate() : null;

  const panel = !opening && statsPanelPlanet ? (
    <PlanetStatsPanel
      mobile={mobile}
      chart={chart}
      planet={statsPanelPlanet}
      tension={state?.[statsPanelPlanet]?.tension ?? 0}
      cx={panelPlacement.cx}
      cy={panelPlacement.cy}
      height={panelHeight}
      actions={statsPanelActions}
      effect={statsPanelEffect}
      resolvePreview={projection?.deltas[statsPanelPlanet]?.resolve}
      study={statsPanelStudy}
      onToggleStudy={onToggleStudy}
    />
  ) : null;

  return (
    <>
    <svg
      ref={svgRef}
      viewBox={CHART_VIEWBOX}
      overflow="visible"
      className={["chart-svg", tuning.showGlow ? "" : "no-glow", className ?? ""].filter(Boolean).join(" ")}
      style={style}
      data-guide={side ? `wheel-${side}` : undefined}
      role="img"
      aria-label={`${chart.name} natal chart${side === "other" ? " (other)" : ""}`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        {PLANETS.map((p) => {
          const c = PLANET_PRIMARY[p];
          return (
            <radialGradient key={`b-${p}`} id={`v2-bloom-${p}`}>
              <stop offset="0%" stopColor={c} stopOpacity={CHART_STYLE.glow.colorField.core} />
              <stop offset="60%" stopColor={c} stopOpacity={CHART_STYLE.glow.colorField.mid} />
              <stop offset="100%" stopColor={c} stopOpacity="0" />
            </radialGradient>
          );
        })}
        {PLANETS.map((p) => {
          const c = PLANET_PRIMARY[p];
          return (
            <radialGradient key={`h-${p}`} id={`v2-halo-${p}`}>
              <stop offset="0%" stopColor={c} stopOpacity={CHART_STYLE.glow.halo.core} />
              <stop offset="50%" stopColor={c} stopOpacity={CHART_STYLE.glow.halo.mid} />
              <stop offset="100%" stopColor={c} stopOpacity="0" />
            </radialGradient>
          );
        })}
        {/* Valence bloom — soft heal/harm glow behind a planet receiving a hit. */}
        {(["Testimony", "Affliction"] as const).map((pol) => (
          <radialGradient key={`vb-${pol}`} id={`v2-valence-${pol}`}>
            <stop offset="0%" stopColor={VALENCE_COLOR[pol]} stopOpacity={CHART_STYLE.glow.valence.core} />
            <stop offset="55%" stopColor={VALENCE_COLOR[pol]} stopOpacity={CHART_STYLE.glow.valence.mid} />
            <stop offset="100%" stopColor={VALENCE_COLOR[pol]} stopOpacity="0" />
          </radialGradient>
        ))}
        <radialGradient id="v2-combust-flash">
          <stop offset="0%" stopColor={COMBUST_WARNING} stopOpacity={CHART_STYLE.combust.flash.core} />
          <stop offset="40%" stopColor={COMBUST_WARNING} stopOpacity={CHART_STYLE.combust.flash.mid} />
          <stop offset="100%" stopColor={COMBUST_WARNING} stopOpacity="0" />
        </radialGradient>
        <clipPath id="v2-wheel-clip">
          <circle cx={CHART_CENTER} cy={CHART_CENTER} r={OUTER_RING_R} />
        </clipPath>
      </defs>

      {/* Field layer */}
      {fieldBlooms}
      {substrate}

      {/* Diagram layer: rings + ticks + sign labels + aspect web */}
      <circle cx={CHART_CENTER} cy={CHART_CENTER} r={OUTER_RING_R}
        fill="none" stroke={NEUTRAL.gold} strokeOpacity={CHART_STYLE.ring.outer.opacity} strokeWidth={CHART_STYLE.ring.outer.stroke} />
      <circle cx={CHART_CENTER} cy={CHART_CENTER} r={INNER_RING_R}
        fill="none" stroke={NEUTRAL.gold} strokeOpacity={CHART_STYLE.ring.inner.opacity} strokeWidth={CHART_STYLE.ring.inner.stroke} />
      <SignTicks />
      <SignLabels chart={chart} activeHouse={tuning.showHouseHighlight ? activeHouse : undefined} showGlow={tuning.showGlow} />
      {aspectLines}
      {propagationLines}

      {/* Planet layer: halos + glyphs. */}
      {points.map((p) => {
        const combusted = planetCombusted(p.planet);
        const unlocked = isUnlocked(p.planet);
        const isSelected = !opening && selectedPlanet === p.planet;
        const isActive = !opening && ((allActive && !combusted) || activePlanet === p.planet);
        const isHovered = !opening && hoveredPlanet === p.planet;
        const isActionPulse = !opening && actionPulsePlanet === p.planet;
        const isCombusting = combustingPlanets?.has(p.planet) ?? false;
        const effectPolarity = opening ? undefined : effectPlanets?.get(p.planet);
        return (
          <PlanetGlyph
            key={p.planet}
            tuning={tuning}
            point={p}
            hitRadius={mobile ? Math.min(MOBILE_PLANET_HIT_R, ...points
              .filter((other) => other !== p)
              .map((other) => (Math.hypot(p.cx - other.cx, p.cy - other.cy) - MOBILE_PLANET_HIT_GAP) / 2)) : undefined}
            combusted={combusted}
            ghost={!unlocked}
            selected={isSelected}
            active={isActive}
            hovered={isHovered}
            onClick={handleClick}
            onHover={handleHover}
            onFocus={handleFocus}
            passive={passive || !!opening}
            eligible={interactionPlanets ? interactionPlanets.has(p.planet) : !combusted}
            invite={inviteInteraction && !opening && !selectedPlanet}
            ringVerb={ringVerb}
            actionPulse={isActionPulse}
            necessityAccent={opening?.entries.some((entry) => entry.planet === p.planet)}
            combusting={isCombusting}
            effectPolarity={effectPolarity}
            animationEpoch={animationEpoch}
            guideId={side ? `planet-${side}-${p.planet.toLowerCase()}` : undefined}
          />
        );
      })}

      {opening?.phase === "revival" && points.map((p) =>
        isUnlocked(p.planet) && opening.revived?.includes(p.planet) ? (
          <circle key={`revival-${p.planet}`} cx={p.cx} cy={p.cy} r={p.glyphR + 9}
            fill={`url(#v2-halo-${p.planet})`} className="necessity-revival" pointerEvents="none" />
        ) : null,
      )}

      {/* Arc layer: above every planet's halo — the arc is
          the primary read of how much a planet can still absorb, so a
          neighbour's bloom must not sit on top of it. A combusted planet has
          nothing left to absorb, so it drops the arc entirely rather than
          showing a spent track. */}
      {!hideResolveArc && points.map((p) => {
        if (!isUnlocked(p.planet)) return null;
        const projected = opening ? undefined : projection?.deltas[p.planet];
        if (planetCombusted(p.planet) && !(projected?.polarity === "Testimony" && projected.delta > 0)) return null;
        return (
          <PlanetArc
            key={p.planet}
            point={p}
            placement={chart.planets[p.planet]}
            tension={state?.[p.planet]?.tension ?? 0}
            projection={opening ? undefined : projection?.deltas[p.planet]}
            openingPhase={opening?.phase}
            necessity={opening?.entries.find((entry) => entry.planet === p.planet)}
            guideId={side ? `arc-${side}-${p.planet.toLowerCase()}` : undefined}
          />
        );
      })}

      {/* Combust flash: over the planets and arcs, kept inside the wheel. */}
      <g clipPath="url(#v2-wheel-clip)" pointerEvents="none">
        {points.map((p) => combustingPlanets?.has(p.planet) ? (
          <circle key={`flash-${p.planet}-${animationEpoch ?? 0}`} cx={p.cx} cy={p.cy}
            r={CHART_STYLE.combust.flash.radius} fill="url(#v2-combust-flash)"
            className="anim-combust-flash" />
        ) : null)}
      </g>

      {/* What is arriving here stays at the centre; the readout leaves it clear. */}
      {!opening && incoming && <IncomingMark verb={incoming.verb} amount={incoming.amount} />}

      {opening && (
        <g className="necessity-opening"
          role="status" aria-label="Chart opening.">
          {opening.phase !== "revival" && <NecessityMark />}
        </g>
      )}

      {/* Where the panel opens, marked for the guide, which keeps its notes off it. */}
      {side && statsPanelReserveActions && (
        <rect data-guide={`panel-slot-${side}`}
          x={panelPlacement.cx - PLANET_STATS_PANEL_W / 2} y={panelPlacement.cy - panelHeight / 2}
          width={PLANET_STATS_PANEL_W} height={panelHeight}
          fill="none" pointerEvents="none" />
      )}

      {/* Stats panel last = highest z. When it clashes with a planet in a busy
          chart, the panel sits on top — it's the focused read. */}
      {!mobile && panel}
    </svg>
    {mobile && panel}
    </>
  );
}

export function aspectKey(from: PlanetName, to: PlanetName): string {
  return `${from}->${to}`;
}

// ─── Internal pieces ────────────────────────────────────────────────────

function PlanetGlyph({
  tuning,
  point, hitRadius, combusted, ghost,
  selected, active, hovered,
  onClick, onHover, onFocus, passive, eligible, invite, ringVerb,
  actionPulse, necessityAccent, combusting,
  effectPolarity,
  animationEpoch,
  guideId,
}: {
  tuning: ChartTuning;
  point: PlanetPoint;
  hitRadius?: number;
  combusted: boolean;
  ghost: boolean;
  selected: boolean;
  active: boolean;
  hovered: boolean;
  onClick?: (p: PlanetName) => void;
  onHover?: (p: PlanetName | null) => void;
  onFocus?: (p: PlanetName | null) => void;
  passive: boolean;
  eligible: boolean;
  invite: boolean;
  ringVerb?: Polarity | null;
  actionPulse: boolean;
  necessityAccent?: boolean;
  combusting: boolean;
  effectPolarity?: Polarity;
  animationEpoch?: number;
  guideId?: string;
}) {
  const c = PLANET_PRIMARY[point.planet];
  const sec = PLANET_SECONDARY[point.planet];
  // Active state is carried by the ring, not glyph size.
  const r = point.glyphR;
  const interactive = !passive && (!!onClick || !!onHover) && eligible && !ghost;
  const [focused, setFocused] = useState(false);

  const handleClick = onClick && interactive
    ? (e: MouseEvent) => { e.stopPropagation(); onClick(point.planet); }
    : undefined;
  const handleEnter = onHover && interactive ? () => onHover(point.planet) : undefined;
  const handleLeave = onHover && interactive ? () => onHover(null) : undefined;

  if (ghost) {
    // Same shape, ghostly.
    return (
      <g transform={`translate(${point.cx}, ${point.cy})`}>
        <circle r={point.glyphR} fill="none"
          stroke={c} strokeOpacity={CHART_STYLE.ghost.outlineOpacity}
          strokeWidth={Math.max(CHART_STYLE.planet.rimStrokeMin, point.glyphR * CHART_STYLE.planet.rimStrokeRatio)}
          strokeDasharray={CHART_STYLE.ghost.dash} />
        <text textAnchor="middle" dominantBaseline="central"
          fontSize={Math.round(point.glyphR * CHART_STYLE.planet.symbolRatio)} fill={c} fillOpacity={CHART_STYLE.ghost.glyphOpacity}
          fontFamily="'Cormorant Garamond', 'Noto Sans Symbols 2', 'Apple Symbols', serif"
          fontWeight={600}
          style={{ pointerEvents: "none", userSelect: "none" }}>
          {PLANET_GLYPH[point.planet]}
        </text>
      </g>
    );
  }

  const fill = combusted ? NEUTRAL.char : c;
  const fillOpacity = combusted ? CHART_STYLE.planet.discCombustedOpacity : CHART_STYLE.planet.discOpacity;
  // Glyph in a deep shade of the planet's own color: colored and high-contrast
  // (via value), but on-palette — same hue family, so no complementary clash
  // and the rainbow corona stays coherent.
  const glyphFill = combusted ? NEUTRAL.mist : deepShade(c);

  // Outer wrapper carries the optional action-glow pulse. The desaturation
  // envelope (.anim-combust) lives on the inner glyph wrapper so the burst /
  // ripple overlays don't desaturate with it.
  const epoch = animationEpoch ?? 0;
  const outerClass = necessityAccent ? "necessity-accent" : actionPulse ? "anim-action-glow" : undefined;
  const glyphClass = combusted || combusting ? "anim-combust" : undefined;

  const ringShown = active || selected || ((invite || focused) && interactive);
  const ringSteady = active || selected || hovered || focused;
  // Neutral at rest, the verb once one is determined — the same grammar as the
  // Resolve arc inside it. The ring used to restate the planet's own colour,
  // which the disc, the glyph and the halo already carry three times over, so
  // the hue was decoration; spending it on the verb is what lets a precommit
  // read at its source rather than only through its consequences on the other
  // chart.
  //
  // Mist, not bone: the arc is bone, and a bone ring six units outside it was
  // perceptually the same colour (ΔE 0). Mist separates them (ΔE 31) and matches
  // what the neutral scale is for — bone is state, mist is affordance. Testify
  // is the pair this costs (ΔE 61 → 41, still far past the threshold where two
  // colours read apart); afflict slightly gains. The ring stays legible as an
  // invite because the breath marks the tappable, not the brightness.
  const indicatedVerb = active || selected ? ringVerb : null;
  const ringColor = indicatedVerb ? VALENCE_COLOR[indicatedVerb] : NEUTRAL.mist;

  return (
    <g
      transform={`translate(${point.cx}, ${point.cy})`}
      onClick={handleClick}
      role={handleClick ? "button" : undefined}
      tabIndex={handleClick ? 0 : undefined}
      aria-label={handleClick ? point.planet : undefined}
      aria-pressed={handleClick ? selected : undefined}
      onKeyDown={handleClick ? (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          if (!e.repeat) onClick?.(point.planet);
        }
      } : undefined}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onPointerEnter={handleEnter ? playHoverSound : undefined}
      onFocus={(e) => {
        setFocused(true);
        if (interactive) onFocus?.(point.planet);
        if (handleEnter) playFocusSound(e);
      }}
      onBlur={() => {
        setFocused(false);
        if (interactive) onFocus?.(null);
      }}
      style={{ cursor: interactive ? "pointer" : "default", color: c }}
      className={outerClass}
    >
      {handleClick && hitRadius != null && (
        <circle className="planet-hit-area" r={hitRadius} fill="transparent" pointerEvents="all" aria-hidden="true" />
      )}
      {active && tuning.showGlow && (
        <circle
          className="anim-active-halo"
          r={ACTIVE_HALO_R}
          fill={`url(#v2-halo-${point.planet})`}
          style={{ pointerEvents: "none" }}
        />
      )}
      {indicatedVerb && ringShown && <PlanetCorona verb={indicatedVerb} />}
      {/* One ring, three readings. It breathes in the planet's own color while
          the planet is merely tappable, so the eye lands on the choices; it goes
          steady under hover, under selection, and on the opponent's acting
          planet. Hover and selection can share it because they never coexist —
          selecting clears the invite on every planet and suppresses hover — and
          because only selection opens the action fan-out. The halo goes steady
          with it, so a committed choice can't read dimmer than a hovered one. */}
      {ringShown && !active && tuning.showGlow && (
        <circle r={INVITE_HALO_R}
          fill={`url(#v2-halo-${point.planet})`}
          className={ringSteady ? undefined : "anim-invite-glow"}
          style={{ opacity: ringSteady ? CHART_STYLE.invite.halo.steady : undefined, pointerEvents: "none" }} />
      )}
      {ringShown && (
        <circle r={INTERACTION_RING_R} fill="none"
          stroke={ringColor} strokeWidth={CHART_STYLE.interactionRing.stroke}
          className={ringSteady ? "invite-ring" : "invite-ring anim-invite-ring"}
          style={{
            // The class's drop-shadow is currentColor, so the glow follows the
            // stroke rather than staying on the planet's hue.
            color: ringColor,
            opacity: ringSteady ? CHART_STYLE.interactionRing.steady : undefined,
            pointerEvents: "none",
          }} />
      )}
      {/* Receive-pulse: soft in-place valence glow behind the glyph when this
          planet takes testimony (heal) or affliction (harm) this beat. Behind
          the glyph so the symbol stays readable; an opacity bloom, not an
          outward ring, so it reads apart from the combust burst. */}
      {effectPolarity && !combusting && (
        <circle
          key={`bloom-${epoch}-${effectPolarity}`}
          r={r + 9}
          fill={`url(#v2-valence-${effectPolarity})`}
          className="anim-effect-bloom"
          style={{ pointerEvents: "none" }}
        />
      )}
      <g className={glyphClass}>
        {/* The guide measures the disc, not the group: the halo and ring
            around it breathe, and a box that breathes moves the guide's ring. */}
        <circle r={r} data-guide={guideId}
          fill={fill} fillOpacity={fillOpacity}
          stroke={sec} strokeOpacity={CHART_STYLE.planet.rimOpacity}
          strokeWidth={Math.max(CHART_STYLE.planet.rimStrokeMin, r * CHART_STYLE.planet.rimStrokeRatio)} />
        <text textAnchor="middle" dominantBaseline="central"
          fontSize={Math.round(r * CHART_STYLE.planet.symbolRatio)}
          fill={glyphFill}
          fontFamily="'Cormorant Garamond', 'Noto Sans Symbols 2', 'Apple Symbols', serif"
          fontWeight={600}
          style={{ pointerEvents: "none", userSelect: "none" }}>
          {PLANET_GLYPH[point.planet]}
        </text>
      </g>
      {combusting && (
        <>
          <circle
            key={`ripple-${epoch}`}
            r={r + 2}
            fill="none"
            stroke={COMBUST_WARNING}
            strokeOpacity={CHART_STYLE.combust.ripple.opacity}
            strokeWidth={CHART_STYLE.combust.ripple.stroke}
            className="anim-combust-ripple"
            style={{ pointerEvents: "none", "--combust-scale": CHART_STYLE.combust.ripple.scale } as CSSProperties}
          />
          {/* A second ring, slightly delayed, behind the first. */}
          <circle
            key={`ripple2-${epoch}`}
            r={r + 2}
            fill="none"
            stroke={COMBUST_WARNING}
            strokeOpacity={CHART_STYLE.combust.shockwave.opacity}
            strokeWidth={CHART_STYLE.combust.shockwave.stroke}
            className="anim-combust-ripple-2"
            style={{ pointerEvents: "none", "--combust-scale": CHART_STYLE.combust.shockwave.scale } as CSSProperties}
          />
        </>
      )}
    </g>
  );
}

/**
 * Resolve arc — the planet's Resolve drawn at 1 point of tension = 2°.
 * Resolve is a multiple of 12 (combust.ts).
 * The mapping is absolute rather than normalized:
 * arc length is proportional to Resolve, so a resting chart shows which planets are sturdy
 * without a number, and one incoming magnitude draws the same sweep on every
 * planet — the player learns what 48 looks like once and can then scan seven
 * gaps against it.
 *
 * The Resolve end is pinned at 6 o'clock and tension accumulates toward it,
 * so the bright span — what the planet can still absorb — shortens by its free
 * end descending into the anchor, and combustion is that span closing. Every
 * planet dies at the same point on the dial.
 *
 * Rejected: normalized (every planet's Resolve sweeping a full 360°). It reads as a
 * fraction, which needs a complete-circle track to read against — and complete
 * circles are the interaction ring's signal. It also flattens the resting
 * chart, since every undamaged planet would look identical.
 */
function PlanetArc({
  point, placement, tension, projection, guideId, openingPhase, necessity,
}: {
  point: PlanetPoint;
  placement: PlanetPlacement;
  tension: number;
  projection?: ProjectionChip;
  openingPhase?: NecessityAnimationPresentation["phase"];
  necessity?: NecessityEntry;
  guideId?: string;
}) {
  const resolve = getEffectiveStatsFromPlacement(placement).resolve;
  if (resolve <= 0) return null;
  const r = RESOLVE_ARC_R;
  const stroke = CHART_STYLE.resolveArc.stroke;
  const degreesPerPoint = CHART_STYLE.resolveArc.degreesPerPoint;
  // Remaining Resolve sets the angular distance back from the combustion anchor.
  const at = (a: number) =>
    RESOLVE_ARC_ANCHOR_DEG - (resolve - a) * degreesPerPoint;
  const spent = clamp(tension, 0, resolve);

  // The projected span runs between the current boundary and where the blow
  // would put it — one segment either way, since testimony just moves it back.
  //
  // A blow that closes the span turns ember instead of amber. Length cannot
  // carry this: the span clamps at Resolve, so a planet that dies shows a
  // *shorter* mark than one that survives, and "more amber is worse" reads
  // exactly backwards. Colour makes it categorical — which of these dies —
  // rather than a comparison of two lengths. The predicate is `wouldCombust`
  // itself, not a second reading of the same arithmetic.
  let diff: { from: number; to: number; color: string } | null = null;
  if (necessity) {
    // Before settlement the base arc still holds its pre-necessity state.
    const from = openingPhase === "settle" ? Math.max(0, spent - necessity.amount) : spent;
    const to = clamp(from + necessity.amount, from, resolve);
    if (to > from) diff = { from, to, color: to >= resolve ? COMBUST_WARNING : VALENCE_COLOR.Affliction };
  } else if (projection) {
    const harm = projection.polarity !== "Testimony";
    const signed = harm ? Math.abs(projection.delta) : -Math.abs(projection.delta);
    const finalResolve = projection.resolve?.resolve ?? resolve;
    const finalTension = projection.resolve?.tension ?? clamp(spent + signed, 0, resolve);
    // Express the final remaining Resolve against the current Resolve so
    // the same arc can show both tension and Resolve changing together.
    const projected = resolve - Math.max(0, finalResolve - finalTension);
    if (projected !== spent) {
      const losingCapacity = projected > spent;
      const fatal = losingCapacity && finalTension >= finalResolve;
      diff = {
        from: Math.min(spent, projected),
        to: Math.max(spent, projected),
        color: fatal ? COMBUST_WARNING
          : losingCapacity ? VALENCE_COLOR.Affliction
          : VALENCE_COLOR.Testimony,
      };
    }
  }

  return (
    <g data-guide={guideId} transform={`translate(${point.cx}, ${point.cy})`} style={{ pointerEvents: "none" }}>
      {/* The whole Resolve, faint. What shows through is the tension already
          taken. */}
      <ArcStroke r={r} from={at(resolve - Math.max(resolve, projection?.resolve?.resolve ?? resolve))} to={at(resolve)}
        stroke={NEUTRAL.bone} opacity={CHART_STYLE.resolveArc.trackOpacity} width={stroke} />
      {spent < resolve && (
        <ArcStroke r={r} from={at(spent)} to={at(resolve)}
          stroke={NEUTRAL.bone} opacity={CHART_STYLE.resolveArc.remainingOpacity} width={stroke} />
      )}
      {diff && (
        // `color` feeds the class's currentColor drop-shadow, so the glow
        // follows the verb — and the ember, when the blow is fatal.
        <g
          key={openingPhase ?? "projection"}
          className={`arc-diff ${openingPhase ? `necessity-arc necessity-${openingPhase}` : ""}`}
          style={{
            color: diff.color,
            "--arc-diff-glow": `${CHART_STYLE.resolveArc.diffGlow}px`,
          } as CSSProperties}
        >
          <ArcStroke r={r} from={at(diff.from)} to={at(diff.to)}
            stroke={diff.color} opacity={CHART_STYLE.resolveArc.diffOpacity}
            width={CHART_STYLE.resolveArc.diffStroke} />
        </g>
      )}
    </g>
  );
}

/** One arc of a circle centered on the local origin, `from`→`to` in the same
 *  degree convention as `polar` (0 = 3 o'clock, increasing counterclockwise on
 *  screen). A full sweep draws a circle because the arc endpoints coincide.
 *  This applies to the track, remaining span, and projection alike. */
function ArcStroke({
  r, from, to, stroke, opacity, width,
}: {
  r: number; from: number; to: number;
  stroke: string; opacity: number; width: number;
}) {
  const shared = {
    fill: "none" as const,
    stroke,
    strokeOpacity: opacity,
    strokeWidth: width,
  };
  if (to - from >= 360) return <circle r={r} {...shared} />;
  const a = polar(0, 0, r, from);
  const b = polar(0, 0, r, to);
  const large = to - from > 180 ? 1 : 0;
  // sweep-flag 0 draws counterclockwise on screen (SVG's y axis points down).
  return (
    <path d={`M ${a.x} ${a.y} A ${r} ${r} 0 ${large} 0 ${b.x} ${b.y}`}
      strokeLinecap="round" {...shared} />
  );
}

/**
 * The corona — an acting planet's verb, drawn as streamers radiating past the
 * interaction ring. Colour already carries the verb on the ring; this carries it
 * in silhouette too, so "which planet is acting, and how" reads as one shape
 * rather than as a hue the player has to recall.
 *
 * Radial line segments are the one primitive still free around a planet: the
 * filled circle is the disc, a complete circle is the interaction ring, a partial
 * arc is Resolve, a gradient bloom is identity, and an expanding circle is
 * combustion. Rays terminate in empty space, so they can't be read as aspect
 * lines, which always span planet to planet.
 */
function PlanetCorona({ verb }: { verb: Polarity }) {
  const spec = CHART_STYLE.corona[verb];
  const span = spec.reach - CORONA_INNER_R;
  const rays = Array.from({ length: spec.rays }, (_, i) => {
    // Every other ray falls short on an afflict corona, which is what breaks the
    // outline into a flare. `flare: 1` leaves testify's fringe even.
    const reach = CORONA_INNER_R + span * (i % 2 === 0 ? 1 : spec.flare);
    const deg = (360 / spec.rays) * i;
    const a = polar(0, 0, CORONA_INNER_R, deg);
    const b = polar(0, 0, reach, deg);
    return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
  });
  return (
    <g
      className="planet-corona"
      style={{ animationDuration: spec.turn, animationDirection: spec.spin }}
      stroke={VALENCE_COLOR[verb]}
      strokeWidth={spec.stroke}
      strokeOpacity={spec.opacity}
      strokeLinecap={spec.cap}
    >
      {rays}
    </g>
  );
}

function NecessityMark() {
  const spec = CHART_STYLE.necessity;
  return (
    <g transform={`translate(${CHART_CENTER}, ${CHART_CENTER})`}>
      <g className="planet-corona" style={{ animationDuration: spec.turn }}
        fill="none" stroke={NEUTRAL.gold} strokeWidth={spec.stroke} strokeOpacity={spec.opacity}>
        <circle r={spec.radius} />
        {Array.from({ length: spec.rays }, (_, i) => {
          const deg = (360 / spec.rays) * i;
          const end = polar(0, 0, spec.radius - spec.rimGap, deg);
          return <line key={i} x1={0} y1={0} x2={end.x} y2={end.y} />;
        })}
      </g>
    </g>
  );
}

/**
 * The incoming mark — the corona again, at the wheel's centre, around the
 * magnitude rather than around a planet: the corona is the verb wherever it is,
 * the source around a disc and the destination around nothing. Exempt from the
 * cluster budget for the same reason the corona is — only one blow is in
 * flight, and the nearest planets are at radius 95.
 *
 * The magnitude is a count of rings, one per 12 points, filling inward from
 * the interaction ring's radius: a 12 is the bare ring, a 72 fills the disc.
 * The outer ring is fixed, so the mark keeps one footprint and the corona one
 * seat whatever arrives — density is the magnitude, not size. Rejected: a
 * fixed pitch, rings growing outward with the corona riding the outermost. It
 * counts more cleanly past four rings, but a 72 afflict reaches the planet
 * band.
 *
 * It carries the magnitude through resolution, when the panel has closed at
 * commit and its Testify/Afflict button — the only other place your own
 * outgoing figure is stated — has gone with it.
 */
function IncomingMark({ verb, amount }: { verb: Polarity; amount?: number }) {
  const c = VALENCE_COLOR[verb];
  // Revival has no fixed lattice magnitude; its corona still names the effect.
  const rings = (amount ?? 0) / 12;
  return (
    <g data-guide="incoming" transform={`translate(${CHART_CENTER}, ${CHART_CENTER})`} style={{ pointerEvents: "none" }}>
      <PlanetCorona verb={verb} />
      {/* Steady, never breathing: the mark is not tappable and never will be,
          and steady is already the ring's reading for a settled thing. */}
      <g fill="none" stroke={c} strokeWidth={CHART_STYLE.interactionRing.stroke}
        className="invite-ring"
        style={{ color: c, opacity: CHART_STYLE.interactionRing.steady }}>
        {Array.from({ length: rings }, (_, i) => (
          <circle key={i} r={INTERACTION_RING_R - i * INCOMING_RING_PITCH} />
        ))}
      </g>
    </g>
  );
}

function SignTicks() {
  const lines = [];
  for (let i = 0; i < 12; i++) {
    const ang = 180 + i * 30;
    const a = polar(CHART_CENTER, CHART_CENTER, TICK_INNER_R, ang);
    const b = polar(CHART_CENTER, CHART_CENTER, TICK_OUTER_R, ang);
    lines.push(
      <line key={`tick_${i}`}
        x1={a.x} y1={a.y} x2={b.x} y2={b.y}
        stroke={NEUTRAL.gold} strokeOpacity={CHART_STYLE.tick.opacity} strokeWidth={CHART_STYLE.tick.stroke} strokeLinecap="round" />,
    );
  }
  return <g>{lines}</g>;
}

function SignLabels({ chart, activeHouse, showGlow }: Pick<ChartProps, "chart" | "activeHouse"> & { showGlow: boolean }) {
  const ascSignIdx = SIGNS.indexOf(chart.ascendantSign);
  const activeSign = activeHouse ? houseSign(chart, activeHouse) : undefined;
  const activeColor = activeHouse ? PLANET_PRIMARY[HOUSES[activeHouse - 1]!.ruler] : undefined;
  const out = [];
  for (let i = 0; i < 12; i++) {
    const sign = SIGNS[i]!;
    const active = sign === activeSign;
    const offset = (i - ascSignIdx + 12) % 12;
    const ang = 180 + offset * 30 + 15;
    const p = polar(CHART_CENTER, CHART_CENTER, SIGN_LABEL_R, ang);
    out.push(
      <g key={`sl_${i}`} transform={`translate(${p.x}, ${p.y})`}
        fill={active ? activeColor : NEUTRAL.bone}
        fillOpacity={active ? CHART_STYLE.signLabel.activeOpacity : CHART_STYLE.signLabel.opacity}
        style={active && showGlow ? { filter: `drop-shadow(0 0 ${CHART_STYLE.signLabel.glow}px ${activeColor})` } : undefined}>
        <text textAnchor="middle" dominantBaseline="central" y={-12}
          fontSize={20}
          letterSpacing="2"
          fontWeight={500}
          // Set inline: the stylesheet's `svg text` rule outranks a font attribute.
          style={{ fontFamily: "var(--serif)", pointerEvents: "none", userSelect: "none" }}>
          {SIGN_LABELS[sign]}
        </text>
        <text textAnchor="middle" dominantBaseline="central" y={14}
          fontSize={22}
          fontFamily="'Cormorant Garamond', 'Noto Sans Symbols 2', 'Apple Symbols', serif"
          style={{ pointerEvents: "none", userSelect: "none" }}>
          {SIGN_GLYPH[sign]}
        </text>
      </g>,
    );
  }
  return <g>{out}</g>;
}

function renderSubstrate() {
  const cx = CHART_CENTER, cy = CHART_CENTER;
  const { hexagramR, vesicaR, vesicaOffset, vesicaCircleCount } = CHART_STYLE.substrate;
  const triangles = hexagramPoints(cx, cy, hexagramR);
  const vesicaCenters = Array.from({ length: vesicaCircleCount }, (_, i) =>
    polar(cx, cy, vesicaOffset, i * 360 / vesicaCircleCount),
  );
  // Gentle full turn (~120s) as SMIL, so the motion lives in the SVG markup
  // itself — exactly what the on-chain NFT SVG will emit. Omitted under
  // prefers-reduced-motion (the still figure reads fine at any angle).
  //
  // The two halves take the same period and opposite signs, so the ground reads
  // as layers rather than one rigid object. They can afford to: the star's reach
  // is inside the vesica's closest approach to centre, so the figures never
  // intersect and opposing them creates no crossings to shimmer. One period,
  // deliberately — two would beat against each other, and a beat is a second
  // rhythm however it is labelled (`docs/presentation/STYLE.md §11`).
  return (
    <g opacity={CHART_STYLE.substrate.opacity}>
      <g>
        <SvgRotation cx={cx} cy={cy} />
        {triangles.map((points, i) => (
          <polygon key={`hex_${i}`} points={points}
            fill="none" stroke={NEUTRAL.bone} strokeWidth={CHART_STYLE.substrate.stroke} />
        ))}
      </g>
      {/* Six circles place crossings on all twelve rays whenever the star is upright. */}
      <g>
        <SvgRotation cx={cx} cy={cy} degrees={360} />
        {vesicaCenters.map((center, i) => (
          <circle key={`vesica_${i}`} cx={center.x} cy={center.y} r={vesicaR}
            fill="none" stroke={NEUTRAL.bone} strokeWidth={CHART_STYLE.substrate.stroke} />
        ))}
      </g>
    </g>
  );
}

// ─── Geometry ───────────────────────────────────────────────────────────

/** Polar→Cartesian with y-axis flipped (math convention y-up; SVG y-down).
 *  Sign offset 0 (= ASC sign) sits at deg=180 (left = 9 o'clock = conventional ASC). */
function polar(cx: number, cy: number, r: number, deg: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy - r * Math.sin(rad) };
}

/** Deep shade of a planet's own color for its glyph: same hue, saturation
 *  nudged up, lightness dropped low. Every disc sits at HSL lightness ≥ ~0.5,
 *  so a fixed low-lightness glyph reads with strong value contrast while
 *  staying in the planet's hue family (no off-palette clash). */
function deepShade(hex: string): string {
  const rgb = parseHexColor(hex);
  if (!rgb) return NEUTRAL.void;
  const [h, s] = rgbToHsl(rgb);
  return hslToHex(h, clamp(s * 1.25 + 0.1, 0.45, 0.95), 0.2);
}

function rgbToHsl([r, g, b]: [number, number, number]): [number, number, number] {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === rn) h = ((gn - bn) / d) % 6;
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  h = h * 60;
  if (h < 0) h += 360;
  return [h, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const to = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`;
}

function parseHexColor(hex: string): [number, number, number] | null {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!match) return null;
  const value = match[1]!;
  return [
    Number.parseInt(value.slice(0, 2), 16),
    Number.parseInt(value.slice(2, 4), 16),
    Number.parseInt(value.slice(4, 6), 16),
  ];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function signMidDeg(signIdx: number, ascSignIdx: number): number {
  const offset = (signIdx - ascSignIdx + 12) % 12;
  return 180 + offset * 30 + 15;
}


function buildPlanetPoints(chart: ChartType, discR: number): PlanetPoint[] {
  const ascIdx = SIGNS.indexOf(chart.ascendantSign);
  const bySign = new Map<SignName, PlanetName[]>();
  for (const planet of PLANETS) {
    const sign = chart.planets[planet].sign;
    const arr = bySign.get(sign) ?? [];
    arr.push(planet);
    bySign.set(sign, arr);
  }

  const out: PlanetPoint[] = [];
  for (const [sign, group] of bySign) {
    const sortedGroup = [...group].sort(
      (a, b) => SPEED_ORDER.indexOf(a) - SPEED_ORDER.indexOf(b),
    );
    const signIdx = SIGNS.indexOf(sign);
    const baseAng = signMidDeg(signIdx, ascIdx);
    const n = sortedGroup.length;
    const pattern = CLUSTER_PATTERNS[n] ?? CLUSTER_PATTERNS[7]!;
    sortedGroup.forEach((planet, i) => {
      const slot = pattern[i] ?? pattern[pattern.length - 1]!;
      const r = slot[0];
      const dAng = slot[1];
      const ang = baseAng + dAng;
      const cart = polar(CHART_CENTER, CHART_CENTER, r, ang);
      out.push({
        planet,
        sign,
        cx: cart.x,
        cy: cart.y,
        glyphR: discR,
        glyphRActive: PLANET_R_ACTIVE,
      });
    });
  }
  return out;
}

/** Find the panel position with maximum clearance to the nearest planet glyph,
 *  by sweeping a grid of candidate centers across the chart interior. The wheel
 *  interior isn't reliably empty — same-sign planets cluster toward the center
 *  (CLUSTER_PATTERNS) — so the panel needs to dodge to the emptiest wedge.
 *  Memoized on points + height, so it runs once per chart. */
function computePanelPlacement(
  points: PlanetPoint[],
  panelH: number,
  reserveCenter: boolean,
): { cx: number; cy: number } {
  if (points.length === 0) return { cx: CHART_CENTER, cy: CHART_CENTER };
  const halfW = PLANET_STATS_PANEL_W / 2;
  const halfH = panelH / 2;
  // The panel rect must stay inside the inner ring with a visual margin.
  const RING_LIMIT = INNER_RING_R - 50;
  const GRID_HALF = 180;
  const STEP = 10;
  // Reserve the larger corona so indicating another verb never shifts the panel.
  const centerR = Math.max(CHART_STYLE.corona.Affliction.reach, CHART_STYLE.corona.Testimony.reach)
    + CHART_STYLE.interactionRing.stroke;

  let bestCx = CHART_CENTER;
  let bestCy = CHART_CENTER;
  let bestOverlap = Infinity; // smaller is better; negative = clearance
  for (let dx = -GRID_HALF; dx <= GRID_HALF; dx += STEP) {
    for (let dy = -GRID_HALF; dy <= GRID_HALF; dy += STEP) {
      // Worst-case corner shares signs with (dx, dy) — only that one matters.
      if (Math.hypot(Math.abs(dx) + halfW, Math.abs(dy) + halfH) > RING_LIMIT) continue;
      if (reserveCenter && Math.hypot(Math.max(0, Math.abs(dx) - halfW), Math.max(0, Math.abs(dy) - halfH)) < centerR) continue;
      const cx = CHART_CENTER + dx;
      const cy = CHART_CENTER + dy;
      const overlap = maxPlanetOverlap(cx, cy, points, panelH);
      if (overlap < bestOverlap) {
        bestOverlap = overlap;
        bestCx = cx;
        bestCy = cy;
      }
    }
  }
  return { cx: bestCx, cy: bestCy };
}

/** Worst overlap between any planet glyph (circle of radius glyphR + buffer)
 *  and the panel rect centered at (panelCx, panelCy). >0 = overlap depth. */
function maxPlanetOverlap(
  panelCx: number,
  panelCy: number,
  points: PlanetPoint[],
  panelH: number,
): number {
  const PANEL_PLANET_BUFFER = 14;
  const left = panelCx - PLANET_STATS_PANEL_W / 2;
  const right = panelCx + PLANET_STATS_PANEL_W / 2;
  const top = panelCy - panelH / 2;
  const bottom = panelCy + panelH / 2;
  let worst = -Infinity;
  for (const p of points) {
    const dx = Math.max(left - p.cx, 0, p.cx - right);
    const dy = Math.max(top - p.cy, 0, p.cy - bottom);
    const dist = Math.hypot(dx, dy);
    const overlap = p.glyphR + PANEL_PLANET_BUFFER - dist;
    if (overlap > worst) worst = overlap;
  }
  return worst;
}
