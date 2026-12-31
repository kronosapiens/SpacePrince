import type { CSSProperties } from "react";
import { svgDialogTrigger } from "./svgDialogTrigger";
import { AchievementGlyph } from "./AchievementGlyph";
import { ACHIEVEMENT_COPY, MARKS } from "@/copy/achievements";
import { ACHIEVEMENTS, achievementBit, type Achievement } from "@/data/achievements";
import { NEUTRAL } from "@/svg/palette";
import { ACHIEVEMENT_SLOTS, ACHIEVEMENT_STYLE as STYLE } from "@/svg/prince-style";

const half = STYLE.side / 2;
const height = half * Math.sqrt(3);

export function AchievementMark({ id, earned, standalone }: {
  id: Achievement["id"];
  earned: boolean;
  standalone?: boolean;
}) {
  const base = ACHIEVEMENT_SLOTS[id - 1]![2] === "up" ? height / 3 : -height / 3;
  const tile = (
    <>
      <polygon
        className="mark-tile"
        points={`0,${-2 * base} ${-half},${base} ${half},${base}`}
        pathLength="1"
        pointerEvents="fill"
        fill={earned ? NEUTRAL.gold : "none"}
        fillOpacity={STYLE.fillOpacity}
        stroke={earned ? NEUTRAL.gold : NEUTRAL.mist}
        strokeWidth={earned ? STYLE.outlineStroke : STYLE.unearnedStroke}
        strokeLinejoin="round"
        opacity={earned ? STYLE.outlineOpacity : STYLE.unearnedOpacity}
      />
      <AchievementGlyph id={id} earned={earned} />
    </>
  );
  if (!standalone) return tile;
  const pad = 4;
  const viewBox = `${-half - pad} ${Math.min(base, -2 * base) - pad} ${STYLE.side + 2 * pad} ${height + 2 * pad}`;
  return <svg viewBox={viewBox} width={STYLE.side + 2 * pad} aria-hidden="true">{tile}</svg>;
}

export function AchievementMarks({ achievements, arriving = 0, onInspect }: {
  achievements: number;
  arriving?: number;
  onInspect?: (achievement: Achievement) => void;
}) {
  return (
    <g fill="none" aria-label={MARKS.title} style={{ "--engraved-opacity": STYLE.engravedOpacity } as CSSProperties}>
      {ACHIEVEMENTS.map((achievement) => {
        const { id } = achievement;
        const [x, y] = ACHIEVEMENT_SLOTS[id - 1]!;
        const bit = achievementBit(id);
        const earned = !!(achievements & bit);
        const trigger = onInspect && svgDialogTrigger(ACHIEVEMENT_COPY[id].name, () => onInspect(achievement));
        return (
          <g key={id} transform={`translate(${x} ${y})`}
            className={arriving & bit ? "mark-arrive" : undefined}
            {...trigger}>
            <AchievementMark id={id} earned={earned} />
          </g>
        );
      })}
    </g>
  );
}
