import { useId } from "react";
import { hashString, mulberry32 } from "@/game/rng";
import { isOver } from "@/game/run";
import type { Prince } from "@/game/types";
import { NEUTRAL } from "@/svg/palette";
import { STAR_RECTANGLES, STAR_STYLE as STYLE } from "@/svg/prince-style";
import { PRINCE_COPY } from "@/copy/interface";

/** Only the star of the run that just ended blooms on the Prince card. */
export function RunStars({ prince, arrivingRunId }: { prince: Prince; arrivingRunId?: string }) {
  const glowId = useId();
  const bloomId = useId();
  // Earlier runs are already finished, including combustions at a lower unlock tier.
  const completed = prince.runs.filter((run, index) =>
    index < prince.runs.length - 1 || isOver(run, prince.chart, prince.numRelationalEncounters),
  );

  return (
    <g fill={NEUTRAL.bone} aria-label={PRINCE_COPY.pastRuns}>
      <defs>
        <radialGradient id={glowId}>
          <stop offset="0%" stopColor={NEUTRAL.bone} stopOpacity={STYLE.glow.core} />
          <stop offset="50%" stopColor={NEUTRAL.bone} stopOpacity={STYLE.glow.mid} />
          <stop offset="100%" stopColor={NEUTRAL.bone} stopOpacity="0" />
        </radialGradient>
      </defs>
      {completed.map((run, index) => {
        const rng = mulberry32(hashString(`${prince.id}_star_${index}`));
        // Equal areas give each rectangle equal probability, with three draws per star.
        const rectangle = STAR_RECTANGLES[Math.floor(rng() * STAR_RECTANGLES.length)]!;
        const x = rectangle.x + rng() * rectangle.width;
        const y = rectangle.y + rng() * rectangle.height;
        // Fixed across the Prince's lifetime; new records never dim older stars.
        const brightness = run.light / (run.light + STYLE.lightScale);
        const coreOpacity = STYLE.minOpacity + brightness * (1 - STYLE.minOpacity);
        const haloOpacity = brightness * brightness;
        const size = Math.sqrt(run.light / STYLE.lightScale);
        const radius = Math.max(STYLE.minRadius, size);
        const star = (
          <g key={run.id} opacity={coreOpacity}>
            <title>{PRINCE_COPY.star(index + 1, run.light)}</title>
            <circle
              cx={x}
              cy={y}
              r={radius}
              fill={`url(#${glowId})`}
              // Cancel group opacity so the halo follows its own score curve.
              fillOpacity={haloOpacity / coreOpacity}
            />
            <circle cx={x} cy={y} r={STYLE.coreRadius} />
          </g>
        );
        if (run.id !== arrivingRunId) return star;
        // The fade runs on a wrapper, since the star's own group carries its opacity.
        return (
          <g key={run.id} className="run-star-arrive">
            {star}
            <g data-arrival="" transform={`translate(${x} ${y})`} pointerEvents="none" aria-hidden="true">
              <defs>
                <radialGradient id={bloomId}>
                  <stop offset="0%" stopColor={NEUTRAL.gold} />
                  <stop offset="13%" stopColor={NEUTRAL.gold} stopOpacity="0.6" />
                  <stop offset="30%" stopColor={NEUTRAL.gold} stopOpacity="0.28" />
                  <stop offset="52%" stopColor={NEUTRAL.gold} stopOpacity="0.12" />
                  <stop offset="100%" stopColor={NEUTRAL.gold} stopOpacity="0" />
                </radialGradient>
              </defs>
              <g className="run-star-bloom">
                <circle r={STYLE.bloom.radius + size * STYLE.bloom.growth} fill={`url(#${bloomId})`} />
                <circle r={STYLE.bloom.coreRadius + size * STYLE.bloom.coreGrowth} />
              </g>
              <circle className="run-star-ring" r={STYLE.ring.radius} fill="none" stroke={NEUTRAL.bone}
                strokeWidth={STYLE.ring.stroke} vectorEffect="non-scaling-stroke" />
            </g>
          </g>
        );
      })}
    </g>
  );
}
