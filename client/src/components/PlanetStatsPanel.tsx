import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CHART_CENTER, OUTER_RING_R } from "@/svg/viewbox";
import type { Chart, PlanetName, PlanetStats, Polarity } from "@/game/types";
import { statElement } from "@/game/data";
import { ACTION_STATS, deriveStatTable, STAT_KEYS } from "@/game/relational";
import { PLANET_ROLE } from "@/copy/flavor";
import { PLANET_GLOSS, describeStat, type StudyKey } from "@/copy/exposition";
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
  other?: boolean;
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
  /** Study mode on — the compact figures unfold into the stat table. */
  study?: boolean;
  /** When provided, the planet name toggles the study table. */
  onToggleStudy?: () => void;
}

// Shared with Chart.tsx's placement and collision search.
// Border and horizontal padding leave 378 viewBox units for the study table.
export const PLANET_STATS_PANEL_W = 432;
export const PLANET_STATS_PANEL_H = 152;
export const PLANET_STATS_PANEL_ACTION_H = 232;
const W = PLANET_STATS_PANEL_W;
const STUDY_LABEL = { ...STAT_LABEL, ...STAT_COLUMNS };
const STUDY_COLUMNS = ["core", "placement", "gains"] as const;
const STUDY_KEYS = [...STUDY_COLUMNS, ...STAT_KEYS];

// Measure the stationary endpoints so the rule and glyphs can reverse mid-fold.
function measureStudyOffsets(content: HTMLElement) {
  const scale = content.getBoundingClientRect().width / content.offsetWidth;
  if (!scale) return;
  const body = content.querySelector<HTMLElement>(".ps-body")!;
  const heading = body.querySelector("thead")!.getBoundingClientRect();
  body.style.setProperty("--ps-rule-y", `${(heading.bottom - body.getBoundingClientRect().top) / scale}px`);

  const rows = content.querySelectorAll(".ps-rowlabel .stat-label svg");
  content.querySelectorAll<HTMLElement>(".ps-stats .stat-label").forEach((slot, i) => {
    const from = slot.getBoundingClientRect();
    const to = rows[i]!.getBoundingClientRect();
    slot.style.setProperty("--ps-offset", `${(to.x - from.x) / scale}px, ${(to.y - from.y) / scale}px`);
  });
}

/** The stats panel — an HTML card inside a `<foreignObject>`, so the browser's
 *  layout engine handles columns, gridlines, spacing, and text wrapping (rather
 *  than hand-computed SVG coordinates). This is client study chrome, not the
 *  on-chain SVG artifact, so HTML-in-SVG is fine here (see style.md). */
export function PlanetStatsPanel({
  chart,
  other,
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
  const table = deriveStatTable(chart.planets[planet]);
  const hasBonus = table.rows.some((row) => row.bonus);
  const [openKey, setOpenKey] = useState<StudyKey | null>(null);
  const toggleKey = (k: StudyKey) => {
    playUISound(openKey === k ? "dismiss" : "select");
    setOpenKey(openKey === k ? null : k);
  };
  const contentRef = useRef<HTMLDivElement>(null);
  const [boxH, setBoxH] = useState(height);
  // Opening an inspection or switching planets lands immediately.
  const [readyPlanet, setReadyPlanet] = useState<PlanetName>();
  useEffect(() => setReadyPlanet(planet), [planet]);
  const ready = readyPlanet === planet ? "is-ready" : "";

  // Follow the active layout, including the card's 1px top and bottom borders.
  useLayoutEffect(() => {
    const el = contentRef.current;
    if (!el) return;
    const measure = () => {
      setBoxH(el.offsetHeight + 2);
      if (study) measureStudyOffsets(el);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  });

  const studyLabel = (key: StudyKey) => (
    <button
      type="button"
      className="ps-study-toggle"
      disabled={!study}
      aria-label={CHART_COPY.explain(STUDY_LABEL[key])}
      aria-expanded={openKey === key}
      onPointerEnter={playHoverSound}
      onFocus={playFocusSound}
      onClick={() => toggleKey(key)}
    >
      <TermText text={STUDY_LABEL[key]} />
    </button>
  );
  const health = Math.max(0, table.totals.resolve - tension);
  const figure = (unit: keyof PlanetStats | "health", value: number, bonus = 0) => {
    const color = unit === "health" ? HEALTH_COLOR : ELEMENT_COLOR[statElement(unit)];
    const change = (preview?.[unit] ?? value) - value;
    return (
      <span key={unit} className={change ? "ps-value is-changing" : "ps-value"} style={{ color }}>
        <TermText text={UNIT_LABEL[unit]} />
        <span className="ps-number"> {value - bonus}
          {bonus > 0 && (
            <span className="ps-bonus" title={STAT_LABEL.luck} style={{ color: FORTUNE_COLOR }}> {signedValue(bonus)}</span>
          )}
          {change !== 0 && <span className="ps-preview"> {signedValue(change)}</span>}
        </span>
      </span>
    );
  };
  const name = <span style={{ color: PLANET_PRIMARY[planet] }}>{planet.toUpperCase()}</span>;
  const epithet = PLANET_ROLE[planet].toUpperCase();
  const x0 = cx - W / 2;
  // Top fixed; study grows downward — unless the grown box would run off the
  // chart's bottom edge, in which case the panel
  // slides up just enough to stay visible. `y` animates alongside `height`.
  const EDGE_MARGIN = 10;
  const yTop = Math.min(cy - height / 2, CHART_CENTER + OUTER_RING_R - EDGE_MARGIN - boxH);

  const card = (
      <div
        className={mobile ? `ps-card ps-mobile ${ready}` : "ps-card"}
        style={mobile ? { height: boxH } : undefined}
        data-guide="planet-panel"
        onClick={(e) => {
          e.stopPropagation();
        }}
      >
        <div className={`ps-content ${study ? "is-open" : ""}`} ref={contentRef}>
          <div className="ps-title">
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
                {study && openKey ? (
                  <button
                    type="button"
                    className="ps-epithet"
                    aria-description={CHART_COPY.showDescription}
                    onPointerEnter={playHoverSound}
                    onFocus={playFocusSound}
                    onClick={() => toggleKey(openKey)}
                  >
                    {epithet}
                  </button>
                ) : <span className="ps-epithet">{epithet}</span>}
              </span>
              <span className="ps-health">{figure("health", health)}</span>
            </div>
          </div>

          <div className="ps-body">
            <div className="ps-study" aria-hidden={!study}>
              <table className={hasBonus ? "ps-table has-bonus" : "ps-table"}>
                {/* Reserve the stat-name column; numeric columns share the rest. */}
                <colgroup>
                  <col className="c-label" />
                  <col span={STUDY_COLUMNS.length} />
                  {hasBonus && <col className="c-bonus" />}
                  <col className="c-total" />
                </colgroup>
                <thead>
                  <tr>
                    <th aria-hidden />
                    {STUDY_COLUMNS.map((key) => <th key={key} scope="col">{studyLabel(key)}</th>)}
                    {hasBonus && <th scope="col" style={{ color: FORTUNE_COLOR }}>{STAT_LABEL.luck}</th>}
                    <th scope="col">{STAT_COLUMNS.total}</th>
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row) => (
                    <tr key={row.key}>
                      <td className="ps-rowlabel">{studyLabel(row.key)}</td>
                      <td>{row.core}</td>
                      <td>{row.placement || ""}</td>
                      <td>{row.gains < 0 ? `−${-row.gains}` : row.gains || ""}</td>
                      {hasBonus && <td>{row.bonus || ""}</td>}
                      <td>{row.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="ps-description">
                <div className="ps-gloss" aria-hidden={openKey !== null}>{PLANET_GLOSS[planet]}</div>
                {STUDY_KEYS.map((key) => (
                  <div key={key} className="ps-blurb" aria-hidden={openKey !== key}>
                    <TermText text={describeStat(chart.planets[planet], key, other)} />
                  </div>
                ))}
              </div>
            </div>
            <div className="ps-compact" aria-hidden={study}>
              <div className="ps-stats">
                {table.rows.map(({ key, total, bonus }) => figure(key, total, bonus))}
              </div>
              {actions && (
                <div className="ps-actions" data-guide="actions">
                  {ACTION_STATS.map(({ key, verb }) => (
                    <button
                      type="button"
                      key={verb}
                      disabled={study}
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
            </div>
          </div>
        </div>
      </div>
  );
  if (mobile) return card;
  return (
    <foreignObject className={`ps-fo ${ready}`} x={x0} y={yTop} width={W} height={boxH} style={{ height: `${boxH}px` }}>
      {card}
    </foreignObject>
  );
}
