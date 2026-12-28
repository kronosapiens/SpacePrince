import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CHART_CENTER, OUTER_RING_R } from "@/svg/viewbox";
import type { Chart, PlanetName, PlanetStats, Polarity } from "@/game/types";
import { statElement } from "@/game/data";
import { ACTION_STATS, deriveStatTable } from "@/game/relational";
import { PLANET_ROLE } from "@/copy/flavor";
import { PLANET_GLOSS, describeStat } from "@/copy/exposition";
import { TermText } from "@/components/TermText";
import { ACTION_NAME, CHART_COPY, signedValue, STAT_COLUMNS, STAT_LABEL, UNIT_LABEL } from "@/copy/interface";
import { ELEMENT_COLOR, FORTUNE_COLOR, HEALTH_COLOR, PLANET_PRIMARY, VALENCE_COLOR } from "@/svg/palette";
import { playUISound } from "@/audio/engine";
import { playFocusSound, playHoverSound } from "@/audio/interaction";

/** The panel owns action layout; the encounter owns preview and commit. */
export interface PlanetStatsActions {
  preview: Polarity | null;
  onChoose: (v: Polarity) => void;
  onPreview: (v: Polarity | null) => void;
}

interface PlanetStatsPanelProps {
  chart: Chart;
  /** Normal document flow below the chart on narrow screens. */
  mobile?: boolean;
  planet: PlanetName;
  tension: number;
  /** Panel center, in chart viewBox units. */
  cx: number;
  cy: number;
  /** Closed reserved height fixes the panel's top, so
   *  study mode grows the box downward without moving it. The live height is
   *  measured from content; this is the placement reserve and first-paint value. */
  height: number;
  actions?: PlanetStatsActions;
  preview?: PlanetStats & { health: number };
  /** Study mode on — the card drops open to the gloss + stat table. */
  study?: boolean;
  /** When provided, the planet name toggles the study table. */
  onToggleStudy?: () => void;
}

// Shared with Chart.tsx's placement and collision search.
// Border and horizontal padding leave 378 viewBox units for the study table.
export const PLANET_STATS_PANEL_W = 432;
export const PLANET_STATS_PANEL_H = 152;
export const PLANET_STATS_PANEL_ACTION_H = 224;
const W = PLANET_STATS_PANEL_W;

/** The stats panel — an HTML card inside a `<foreignObject>`, so the browser's
 *  layout engine handles columns, gridlines, spacing, and text wrapping (rather
 *  than hand-computed SVG coordinates). This is client study chrome, not the
 *  on-chain SVG artifact, so HTML-in-SVG is fine here (see style.md). */
export function PlanetStatsPanel({
  chart,
  mobile = false,
  planet,
  tension,
  cx,
  cy,
  height,
  actions,
  preview,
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

  const table = deriveStatTable(chart.planets[planet]);
  const health = Math.max(0, table.totals.resolve - tension);
  const figure = (unit: keyof PlanetStats | "health", value: number, bonus = 0) => {
    const color = unit === "health" ? HEALTH_COLOR : ELEMENT_COLOR[statElement(unit)];
    const next = preview?.[unit];
    const changed = next !== undefined && next !== value;
    return (
      <span key={unit} className={changed ? "ps-value is-changing" : "ps-value"} style={{ color }}>
        <TermText text={UNIT_LABEL[unit]} /> {value - bonus}
        {bonus > 0 && (
          <span className="ps-bonus" title={STAT_LABEL.luck} style={{ color: FORTUNE_COLOR }}> {signedValue(bonus)}</span>
        )}
        {changed && <span className="ps-preview"> → {next}</span>}
      </span>
    );
  };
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
            <div className="ps-head">
              <span className="ps-name">
                {onToggleStudy ? (
                  <button
                    type="button"
                    className="ps-study-toggle"
                    aria-label={CHART_COPY.study(planet)}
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
              <span className="ps-health">{figure("health", health)}</span>
            </div>
          </div>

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
                    {hasBonus && <th scope="col" style={{ color: FORTUNE_COLOR }}>{STAT_LABEL.luck}</th>}
                    <th scope="col">{STAT_COLUMNS.total}</th>
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row) => (
                    <tr key={row.key}>
                      <td className="ps-rowlabel">
                        <button
                          type="button"
                          className="ps-study-toggle"
                          aria-label={CHART_COPY.explain(STAT_LABEL[row.key])}
                          aria-expanded={openKey === row.key}
                          onPointerEnter={playHoverSound}
                          onFocus={playFocusSound}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleKey(row.key);
                          }}
                        >
                          <TermText text={STAT_LABEL[row.key]} />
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
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="ps-stats">
                {table.rows.map(({ key, total, bonus }) => figure(key, total, bonus))}
              </div>
              {actions && (
                <div className="ps-actions" data-guide="actions">
                  {ACTION_STATS.map(({ key, verb }) => (
                    <button
                      type="button"
                      key={verb}
                      className={`ps-action ${actions.preview === verb ? "is-previewed" : ""}`}
                      data-guide={`action-${key}`}
                      style={{ "--vc": VALENCE_COLOR[verb] } as CSSProperties}
                      onClick={(e) => {
                        e.stopPropagation();
                        actions.onChoose(verb);
                      }}
                      onMouseEnter={() => {
                        hoveredAction.current = verb;
                        actions.onPreview(verb);
                      }}
                      onMouseLeave={() => {
                        hoveredAction.current = null;
                        actions.onPreview(focusedAction.current);
                      }}
                      onPointerEnter={playHoverSound}
                      onFocus={(e) => {
                        focusedAction.current = verb;
                        actions.onPreview(verb);
                        playFocusSound(e);
                      }}
                      onBlur={() => {
                        focusedAction.current = null;
                        actions.onPreview(hoveredAction.current);
                      }}
                    >
                      {ACTION_NAME[verb]} {table.totals[key]}
                    </button>
                  ))}
                </div>
              )}
            </>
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
