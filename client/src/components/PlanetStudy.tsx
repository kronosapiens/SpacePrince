import { useState, type ReactNode } from "react";
import type { PlanetPlacement } from "@/game/types";
import { deriveStatTable, type StatRow } from "@/game/relational";
import { PLANET_ROLE } from "@/copy/flavor";
import { PLANET_INTRODUCTIONS } from "@/copy/planets";
import { PLANET_GLOSS, describeStat, describeStatValue, type StudyKey } from "@/copy/exposition";
import { CHART_COPY, PRINCE_COPY, STAT_COLUMNS, STAT_LABEL, signedValue, statValueLabel, type StatColumn } from "@/copy/interface";
import { FORTUNE_COLOR, PLANET_PRIMARY } from "@/svg/palette";
import { playUISound } from "@/audio/engine";
import { playFocusSound, playHoverSound } from "@/audio/interaction";
import { TermText, type PlanetRenderer } from "./TermText";

const STUDY_LABEL = { ...STAT_LABEL, ...STAT_COLUMNS };
const NATAL_COLUMNS = ["core", "placement"] as const;
const RUN_COLUMNS = [...NATAL_COLUMNS, "gains"] as const;
type PlacementKey = "sign" | "dignity" | "sect";
type Topic = StudyKey | PlacementKey | ReturnType<typeof valueKey>;

function valueKey(row: StatRow, column: StatColumn) {
  return `${row.key}.${column}` as const;
}

export function ReadingTitle({ color, glyph, children }: { color: string; glyph: string; children: ReactNode }) {
  return (
    <>
      <svg viewBox="-32 -32 64 64" width="64" aria-hidden="true">
        <text textAnchor="middle" dominantBaseline="central" fontSize="48" fill={color}>{glyph}</text>
      </svg>
      <h2 className="ps-title">
        {typeof children === "string" ? <span style={{ color }}>{children}</span> : children}
      </h2>
    </>
  );
}

export function ExplainButton({ label, text = label, active, disabled, onClick }: {
  label: string;
  text?: string;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  const content = <TermText text={text} />;
  if (active) return <span className="ps-study-toggle" aria-current="true">{content}</span>;
  return (
    <button
      type="button"
      className="ps-study-toggle"
      disabled={disabled}
      aria-label={CHART_COPY.explain(label)}
      onPointerEnter={playHoverSound}
      onFocus={playFocusSound}
      onClick={onClick}
    >
      {content}
    </button>
  );
}

export function usePlanetStudy(placement: PlanetPlacement, study: boolean, context: "natal" | "run", other = false) {
  const table = deriveStatTable(placement);
  const columns = context === "natal" ? NATAL_COLUMNS : RUN_COLUMNS;
  const valueColumns: StatColumn[] = [...columns];
  if (table.rows.some((row) => row.bonus)) valueColumns.push("bonus");

  const notes: Partial<Record<Topic, string>> = {};
  for (const column of columns) notes[column] = describeStat(column, other);
  for (const row of table.rows) {
    notes[row.key] = describeStat(row.key);
    for (const column of valueColumns) {
      if (row[column]) {
        notes[valueKey(row, column)] = describeStatValue(placement, row, column, other);
      }
    }
  }

  const [selected, setSelected] = useState<Topic | null>(null);
  const placementOpen = selected === "sign" || selected === "dignity" || selected === "sect";
  const openKey = selected && (placementOpen || (study && selected in notes)) ? selected : null;
  const selectTopic = (key: Topic | null) => {
    playUISound(key === null ? "dismiss" : "select");
    setSelected(key);
  };
  const explain = (key: Topic, label: string, text?: string) => (
    <ExplainButton
      label={label}
      text={text}
      disabled={!study && key in notes}
      active={openKey === key}
      onClick={() => selectTopic(key)}
    />
  );
  const description = context === "natal"
    ? PLANET_INTRODUCTIONS[placement.planet][placement.sign]
    : PLANET_GLOSS[placement.planet];
  return {
    placement, context, study, columns, valueColumns, description, table, notes,
    openKey, selectTopic, explain,
  };
}

type Study = ReturnType<typeof usePlanetStudy>;

export function PlanetStudyHeading({
  placement: { planet }, context, study, onToggleStudy, openKey, selectTopic, revealCondition,
}: Study & { onToggleStudy?: () => void; revealCondition?: string }) {
  const corner = context === "natal";
  const name = <span style={{ color: PLANET_PRIMARY[planet] }}>{planet.toUpperCase()}</span>;
  const epithet = (revealCondition ? PRINCE_COPY.unrevealed : PLANET_ROLE[planet]).toUpperCase();
  const triangle = (
    <svg className="ps-tri" viewBox="0 0 10 10" aria-hidden="true">
      <polygon points="0.67,0 9.33,5 0.67,10" fill="currentColor" />
    </svg>
  );
  return (
    <span className="ps-name">
      {onToggleStudy && (
        <button
          type="button"
          className={corner ? "info-card-study" : "ps-study-toggle"}
          aria-label={CHART_COPY.study(planet)}
          aria-expanded={study}
          onPointerEnter={playHoverSound}
          onFocus={playFocusSound}
          onClick={(e) => { e.stopPropagation(); onToggleStudy(); }}
        >
          {corner ? <span className="study-icon">{triangle}</span> : <>{triangle}{name}</>}
        </button>
      )}
      {(corner || !onToggleStudy) && name}
      {openKey ? (
        <button
          type="button"
          className="ps-epithet"
          aria-description={revealCondition ?? CHART_COPY.showDescription}
          onPointerEnter={playHoverSound}
          onFocus={playFocusSound}
          onClick={() => selectTopic(null)}
        >
          {epithet}
        </button>
      ) : <span className="ps-epithet">{epithet}</span>}
    </span>
  );
}

export function PlanetStudyTable({ table, columns, valueColumns, notes, explain }: Study) {
  const hasBonus = valueColumns.includes("bonus");
  const studyLabel = (key: StudyKey) => explain(key, STUDY_LABEL[key]);
  return (
    <table className={hasBonus ? "ps-table has-bonus" : "ps-table"}>
      {/* Reserve the stat-name column; numeric columns share the rest. */}
      <colgroup>
        <col className="c-label" />
        <col span={columns.length} />
        {hasBonus && <col className="c-bonus" />}
        <col className="c-total" />
      </colgroup>
      <thead>
        <tr>
          <th aria-hidden />
          {columns.map((key) => <th key={key} scope="col">{studyLabel(key)}</th>)}
          {hasBonus && <th scope="col" style={{ color: FORTUNE_COLOR }}>{STAT_COLUMNS.bonus}</th>}
          <th scope="col">{STAT_COLUMNS.total}</th>
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row) => (
          <tr key={row.key}>
            <td className="ps-rowlabel">{studyLabel(row.key)}</td>
            {valueColumns.map((column) => {
              const key = valueKey(row, column);
              const value = row[column];
              const text = value < 0 ? signedValue(value) : String(value);
              return <td key={column}>{key in notes && explain(key, statValueLabel(row, column), text)}</td>;
            })}
            <td>{row.total}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function PlanetStudyDescription({
  openKey, description, details = {}, notes, revealCondition, renderPlanet,
}: Study & {
  details?: Partial<Record<PlacementKey, string>>;
  revealCondition?: string;
  renderPlanet?: PlanetRenderer;
}) {
  const explanations = revealCondition ? details : { ...details, ...notes };
  return (
    <div className="ps-description">
      <div className="ps-gloss" aria-hidden={openKey !== null}>{revealCondition ?? description}</div>
      {Object.entries(explanations).map(([key, text]) => (
        <div key={key} className="ps-blurb" aria-hidden={openKey !== key}>
          <TermText text={text} renderPlanet={openKey === key ? renderPlanet : undefined} />
        </div>
      ))}
    </div>
  );
}
