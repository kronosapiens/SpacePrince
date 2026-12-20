import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CHART_CENTER, OUTER_RING_R } from "@/svg/viewbox";
import type { Chart, PlanetName, PlanetStats, Polarity } from "@/game/types";
import { deriveStatTable, STAT_LABEL } from "@/game/relational";
import { PLANET_ROLE } from "@/game/data";
import { PLANET_GLOSS, describeStat } from "@/game/glossary";
import { TermText } from "@/components/TermText";
import { ACTION_NAME } from "@/copy/encounter";
import { FORTUNE_EFFECT, FORTUNE_ROLL, STAT_COLUMNS } from "@/copy/stats";
import { PLANET_PRIMARY, VALENCE_COLOR } from "@/svg/palette";
import { playUISound } from "@/audio/engine";
import { playFocusSound, playHoverSound } from "@/audio/interaction";

/** The panel owns action layout; the encounter owns preview and commit. */
export interface PlanetStatsActions {
  choices: Array<{ verb: Polarity; value: number }>;
  preview: Polarity | null;
  onChoose: (v: Polarity) => void;
  onPreview: (v: Polarity | null) => void;
}

export type PlanetStatsEffect =
  | { verb: Polarity; value: number }
  | { stats: { stat: "testimony" | "affliction" | "luck"; from: number; to: number }[] };

interface PlanetStatsPanelProps {
  chart: Chart;
  /** Normal document flow below the chart on narrow screens. */
  mobile?: boolean;
  planet: PlanetName;
  /** Tension taken so far. The title line shows remaining Resolve
   *  rather than this directly, so it reads as the arc's bright span — the
   *  chart carries that geometrically and nothing else states it as a number. */
  tension: number;
  /** Panel center, in chart viewBox units. */
  cx: number;
  cy: number;
  /** Closed reserved height (from `panelHeightFor`) — fixes the panel's top, so
   *  study mode grows the box downward without moving it. The live height is
   *  measured from content; this is the placement reserve and first-paint value. */
  height: number;
  actions?: PlanetStatsActions;
  /** Actual narrative effect, computed by the encounter's resolver. */
  effect?: PlanetStatsEffect;
  /** Final values for a pending narrative Resolve change. */
  resolvePreview?: { resolve: number; tension: number };
  /** Study mode on — the card drops open to the gloss + stat table. */
  study?: boolean;
  /** When provided, the panel shows the study "i" toggle. */
  onToggleStudy?: () => void;
}

// Shared with Chart.tsx's placement and collision search.
// Border and horizontal padding leave 378 viewBox units for the study table.
export const PLANET_STATS_PANEL_W = 432;
export const PLANET_STATS_PANEL_H = 76;
export const PLANET_STATS_PANEL_ACTION_H = 180;
const W = PLANET_STATS_PANEL_W;
const ACTION_EXTRA = PLANET_STATS_PANEL_ACTION_H - PLANET_STATS_PANEL_H;

/** Closed-panel height — the placement reserve and the panel's fixed top. */
export function panelHeightFor({ actions }: { actions: boolean }): number {
  return actions ? PLANET_STATS_PANEL_H + ACTION_EXTRA : PLANET_STATS_PANEL_H;
}

/** The stats panel — an HTML card inside a `<foreignObject>`, so the browser's
 *  layout engine handles columns, gridlines, spacing, and text wrapping (rather
 *  than hand-computed SVG coordinates). This is client study chrome, not the
 *  on-chain SVG artifact, so HTML-in-SVG is fine here (see STYLE.md). */
export function PlanetStatsPanel({
  chart,
  mobile = false,
  planet,
  tension,
  cx,
  cy,
  height,
  actions,
  effect,
  resolvePreview,
  study = false,
  onToggleStudy,
}: PlanetStatsPanelProps) {
  const hoveredAction = useRef<Polarity | null>(null);
  const focusedAction = useRef<Polarity | null>(null);
  useEffect(() => {
    hoveredAction.current = null;
    focusedAction.current = null;
  }, [planet, study]);
  // A stat's label toggles its explanation below the table, one at a time.
  const [openKey, setOpenKey] = useState<keyof PlanetStats | null>(null);
  const toggleKey = (k: keyof PlanetStats) => {
    playUISound(openKey === k ? "dismiss" : "select");
    setOpenKey(openKey === k ? null : k);
  };
  const contentRef = useRef<HTMLDivElement>(null);
  const [boxH, setBoxH] = useState(height);
  // The height transition is suppressed until the first paint lands, so the
  // panel snaps into being on the initial click rather than growing in. Once
  // ready, later height changes (the study + stat drop-downs) animate.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  // Auto-size the box to its content — no hand-tuned height constants. The
  // foreignObject animates between measured heights (the drop-down), and the
  // card clips its content to that height so it reveals/conceals downward.
  // +2 covers the card's 1px top+bottom border.
  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el || mobile) return;
    const measure = () => setBoxH(el.offsetHeight + 2);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  });

  const { fortunate } = chart.planets[planet];
  const table = deriveStatTable(chart.planets[planet]);
  const name = <span style={{ color: PLANET_PRIMARY[planet] }}>{planet.toUpperCase()}</span>;
  const hasGains = table.rows.some((row) => row.gains);
  const hasBonus = table.rows.some((row) => row.bonus);
  const x0 = cx - W / 2;
  // Top fixed; study grows downward — unless the grown box would run off the
  // chart's bottom edge, in which case the panel
  // slides up just enough to stay visible. `y` animates alongside `height`.
  const EDGE_MARGIN = 10;
  const yTop = Math.min(cy - height / 2, CHART_CENTER + OUTER_RING_R - EDGE_MARGIN - boxH);

  const card = (
      <div
        className={`ps-card${mobile ? " ps-mobile" : ""}`}
        data-guide="planet-panel"
        onClick={(e) => {
          e.stopPropagation();
        }}
      >
        <div className="ps-content" ref={contentRef}>
          <div className={`ps-title ${study ? "is-open" : ""}`}>
            {/* Name and Health share the line. The panel is where
                numbers live, so this is the one place the arc's quantity is
                stated outright, next to the Heal/Damage figures below.
                Health, not tension taken: the arc's bright span is what
                the planet can still absorb, so the number has to count the same
                way or it captions the dark half of the mark. Floored like the
                arc's own clamp, so the two can't disagree. */}
            <div className="ps-head">
              <span className="ps-name">
                {onToggleStudy ? (
                  <button
                    type="button"
                    className="ps-study-toggle"
                    aria-label={`Study ${planet}`}
                    aria-expanded={study}
                    onPointerEnter={playHoverSound}
                    onFocus={playFocusSound}
                    onClick={(e) => { e.stopPropagation(); onToggleStudy(); }}
                  >
                    <svg className="ps-tri" viewBox="0 0 10 10" aria-hidden="true">
                      <polygon points="0.67,0 9.33,5 0.67,10" fill="currentColor" />
                    </svg>
                    {name}
                  </button>
                ) : name}
                <span className="ps-epithet">{PLANET_ROLE[planet].toUpperCase()}</span>
              </span>
              <span className="ps-ratio">
                <span className="ps-ratio-label">{STAT_LABEL.resolve}</span>
                {Math.max(0, table.resolve - tension)}/{table.resolve}
                {resolvePreview && <span className="ps-ratio-preview">→ {Math.max(0, resolvePreview.resolve - resolvePreview.tension)}/{resolvePreview.resolve}</span>}
              </span>
            </div>
          </div>

          {fortunate && (
            <div className="ps-fortune"><TermText text={FORTUNE_EFFECT[fortunate]} /></div>
          )}

          {study ? (
            <div className="ps-study">
              <div className="ps-gloss">{PLANET_GLOSS[planet]}</div>
              <table className={`ps-table ${hasGains ? "has-gains" : ""} ${hasBonus ? "has-bonus" : ""}`}>
                {/* Reserve the stat-name column; numeric columns share the rest. */}
                <colgroup>
                  <col className="c-label" />
                  <col className="c-base" />
                  <col className="c-place" />
                  {hasGains && <col className="c-gains" />}
                  {hasBonus && <col className="c-bonus" />}
                  <col className="c-total" />
                </colgroup>
                <thead>
                  <tr>
                    <th aria-hidden />
                    <th scope="col">{STAT_COLUMNS.core}</th>
                    <th scope="col">{STAT_COLUMNS.placement}</th>
                    {hasGains && <th scope="col">{STAT_COLUMNS.gains}</th>}
                    {hasBonus && <th scope="col">{STAT_LABEL.luck}</th>}
                    <th scope="col">{STAT_COLUMNS.total}</th>
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row) => (
                    <tr key={row.key} className={`ps-statrow ${openKey === row.key ? "is-open" : ""}`}>
                      <td className="ps-rowlabel">
                        <button
                          type="button"
                          className="ps-study-toggle"
                          aria-label={`Explain ${row.label}`}
                          aria-expanded={openKey === row.key}
                          onPointerEnter={playHoverSound}
                          onFocus={playFocusSound}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleKey(row.key);
                          }}
                        >
                          <svg className="ps-tri" viewBox="0 0 10 10" aria-hidden="true">
                            <polygon points="0.67,0 9.33,5 0.67,10" fill="currentColor" />
                          </svg>
                          {row.label}
                        </button>
                      </td>
                      <td>{row.core}</td>
                      <td>{row.placement || ""}</td>
                      {hasGains && <td>{row.gains < 0 ? `−${-row.gains}` : row.gains || ""}</td>}
                      {hasBonus && <td>{row.bonus || ""}</td>}
                      <td>{row.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {openKey && (
                <div className="ps-blurb">
                  <TermText text={describeStat(chart.planets[planet], openKey)} />
                  {openKey === "luck" && <> <TermText text={FORTUNE_ROLL} /></>}
                </div>
              )}
            </div>
          ) : (
            <div className="ps-ops">
              {actions && (
                <div className="ps-actions" data-guide="actions">
                  {actions.choices.map((a) => (
                    <button
                      type="button"
                      key={a.verb}
                      className={`ps-action ${actions.preview === a.verb ? "is-previewed" : ""}`}
                      data-guide={`action-${a.verb.toLowerCase()}`}
                      style={{ "--vc": VALENCE_COLOR[a.verb] } as CSSProperties}
                      onClick={(e) => {
                        e.stopPropagation();
                        actions.onChoose(a.verb);
                      }}
                      onMouseEnter={() => {
                        hoveredAction.current = a.verb;
                        actions.onPreview(a.verb);
                      }}
                      onMouseLeave={() => {
                        hoveredAction.current = null;
                        actions.onPreview(focusedAction.current);
                      }}
                      onPointerEnter={playHoverSound}
                      onFocus={(e) => {
                        focusedAction.current = a.verb;
                        actions.onPreview(a.verb);
                        playFocusSound(e);
                      }}
                      onBlur={() => {
                        focusedAction.current = null;
                        actions.onPreview(hoveredAction.current);
                      }}
                    >
                      {ACTION_NAME[a.verb]} {a.value}
                    </button>
                  ))}
                </div>
              )}
              {effect && ("stats" in effect ? (
                <div className="ps-effect">
                  {effect.stats.map(({ stat, from, to }) => (
                    <div key={stat}><TermText text={STAT_LABEL[stat]} /> {from} → {to}</div>
                  ))}
                </div>
              ) : (
                <div className="ps-effect" style={{ color: VALENCE_COLOR[effect.verb] }}>
                  {ACTION_NAME[effect.verb]} {effect.value}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
  );
  if (mobile) return card;
  return (
    <foreignObject className={`ps-fo ${ready ? "is-ready" : ""}`} x={x0} y={yTop} width={W} height={boxH} style={{ height: `${boxH}px` }}>
      {card}
    </foreignObject>
  );
}
