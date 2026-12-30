import { useState, type Ref } from "react";
import { Chart } from "./Chart";
import { AchievementMarks } from "./AchievementMarks";
import { RunStars } from "./RunStars";
import type { Achievement } from "@/data/achievements";
import type { PlanetName, Prince, SignName } from "@/game/types";
import { unlockedPlanets } from "@/game/unlocks";
import { NEUTRAL } from "@/svg/palette";
import { PRINCE_CHART_INSET } from "@/svg/viewbox";
import { SPANDREL_PATH, STAR_RECTANGLES } from "@/svg/prince-style";
import { PRINCE_COPY } from "@/copy/interface";

export type PrinceSelection = { planet: PlanetName } | { sign: SignName } | { achievement: Achievement } | { runIndex: number };

export function PrinceArtwork({ prince, arrivingMarks, arrivingRunId, onInspect, svgRef }: {
  prince: Prince;
  arrivingMarks?: number;
  arrivingRunId?: string;
  onInspect?: (selection: PrinceSelection) => void;
  svgRef?: Ref<SVGSVGElement>;
}) {
  const [hovered, setHovered] = useState<PlanetName | null>(null);
  return (
    <svg ref={svgRef} className="prince-artwork" viewBox="0 0 800 1000" xmlns="http://www.w3.org/2000/svg" aria-label={PRINCE_COPY.artwork(prince.chart.name)}>
      <rect width="800" height="1000" fill={NEUTRAL.void} />
      <RunStars prince={prince} arrivingRunId={arrivingRunId}
        onInspect={onInspect && ((runIndex) => onInspect({ runIndex }))} />
      <svg
        x={PRINCE_CHART_INSET}
        y={100 + PRINCE_CHART_INSET}
        width={800 - 2 * PRINCE_CHART_INSET}
        height={800 - 2 * PRINCE_CHART_INSET}
        overflow="visible"
      >
        <Chart
          chart={prince.chart}
          unlockedPlanets={unlockedPlanets(prince.numRelationalEncounters)}
          planetDialog={!!onInspect}
          hoveredPlanet={hovered}
          onPlanetHover={onInspect && setHovered}
          onPlanetClick={onInspect && ((planet) => onInspect({ planet }))}
          onSignClick={onInspect && ((sign) => onInspect({ sign }))}
          hideResolveArc
        />
      </svg>
      <AchievementMarks achievements={prince.achievements} arriving={arrivingMarks}
        onInspect={onInspect && ((achievement) => onInspect({ achievement }))} />
      <g fill="none" pointerEvents="none" aria-hidden="true">
        {STAR_RECTANGLES.map((rectangle) => (
          <rect key={rectangle.x} {...rectangle} data-dev-grid="shape" />
        ))}
        <path data-dev-grid="shape" d={SPANDREL_PATH} />
        <path data-dev-grid="shape" d={SPANDREL_PATH} transform="translate(0 1000) scale(1 -1)" />
      </g>
      <rect x="1" y="1" width="798" height="998" fill="none"
        stroke={NEUTRAL.gold} strokeOpacity="0.28" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
