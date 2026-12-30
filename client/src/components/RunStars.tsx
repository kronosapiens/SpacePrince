import { useId, useState, type MouseEvent, type PointerEvent } from "react";
import { playHoverSound } from "@/audio/interaction";
import { hashString, mulberry32 } from "@/game/rng";
import { isOver } from "@/game/run";
import type { Prince } from "@/game/types";
import { NEUTRAL, STAR_CORE } from "@/svg/palette";
import { STAR_RECTANGLES, STAR_STYLE as STYLE } from "@/svg/prince-style";
import { PRINCE_COPY } from "@/copy/interface";
import { svgDialogTrigger } from "./svgDialogTrigger";

function StarGlow({ id }: { id: string }) {
  return (
    <defs>
      <radialGradient id={id}>
        {STYLE.glow.stops.map(([offset, opacity]) => (
          <stop key={offset} offset={offset} stopColor={NEUTRAL.bone} stopOpacity={opacity} />
        ))}
      </radialGradient>
    </defs>
  );
}

function Star({ light, glowId, x = 0, y = 0, bloomId }: {
  light: number;
  glowId: string;
  x?: number;
  y?: number;
  bloomId?: string;
}) {
  // Fixed across the Prince's lifetime; new records never dim older stars.
  const size = Math.sqrt(light / STYLE.lightScale);
  const brightness = light / (light + STYLE.lightScale);
  const coreOpacity = STYLE.minOpacity + brightness * (1 - STYLE.minOpacity);
  // Cancel group opacity so the halo follows its own score curve.
  const haloOpacity = brightness * brightness / coreOpacity;
  const radius = Math.hypot(STYLE.core.radius, size * STYLE.core.growth);
  const spread = STYLE.glow.radius + size * STYLE.glow.growth;
  return (
    <>
      <g opacity={coreOpacity} fill={`url(#${glowId})`} pointerEvents="none">
        <circle cx={x} cy={y} r={spread} fillOpacity={haloOpacity} />
        <circle cx={x} cy={y} r={spread * STYLE.glow.innerScale} fillOpacity={haloOpacity * STYLE.glow.innerOpacity} />
        <circle cx={x} cy={y} r={radius} fill={STAR_CORE} />
      </g>
      {bloomId && <g data-arrival="" transform={`translate(${x} ${y})`} pointerEvents="none" aria-hidden="true">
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
      </g>}
    </>
  );
}

export function JourneyStar({ light }: { light: number }) {
  const glowId = useId();
  return (
    <svg aria-hidden="true" viewBox="-32 -32 64 64">
      <StarGlow id={glowId} />
      <g transform={`scale(${STYLE.inspectionScale})`}>
        <Star light={light} glowId={glowId} />
      </g>
    </svg>
  );
}

/** Only the star of the run that just ended blooms on the Prince card. */
export function RunStars({ prince, arrivingRunId, onInspect }: {
  prince: Prince;
  arrivingRunId?: string;
  onInspect?: (index: number) => void;
}) {
  const glowId = useId();
  const bloomId = useId();
  const [hovered, setHovered] = useState<number>();
  // Earlier runs are already finished, including combustions at a lower unlock tier.
  const stars = prince.runs.filter((run, index) =>
    index < prince.runs.length - 1 || isOver(run, prince.chart, prince.numRelationalEncounters),
  ).map((run, index) => {
    const rng = mulberry32(hashString(`${prince.id}_star_${index}`));
    // Equal areas give each rectangle equal probability, with three draws per star.
    const rectangle = STAR_RECTANGLES[Math.floor(rng() * STAR_RECTANGLES.length)]!;
    return { run, x: rectangle.x + rng() * rectangle.width, y: rectangle.y + rng() * rectangle.height };
  });

  // Hit circles overlap. Resolve both hover and taps by distance, independent of draw order.
  function nearest({ clientX, clientY, currentTarget }: MouseEvent<SVGGElement>) {
    const point = new DOMPoint(clientX, clientY).matrixTransform(currentTarget.getScreenCTM()!.inverse());
    let closest = 0;
    let distance = Infinity;
    stars.forEach(({ x, y }, index) => {
      const d = (point.x - x) ** 2 + (point.y - y) ** 2;
      if (d < distance) {
        closest = index;
        distance = d;
      }
    });
    return closest;
  }

  const pointer = onInspect && {
    onPointerMove(event: PointerEvent<SVGGElement>) {
      if (event.pointerType === "touch") return;
      const index = nearest(event);
      if (index !== hovered) {
        setHovered(index);
        playHoverSound(event);
      }
    },
    onPointerLeave: () => setHovered(undefined),
    onPointerDown(event: PointerEvent<SVGGElement>) {
      if (event.button !== 0) return;
      // Defer focus until click so an overlapping target cannot take it first.
      event.preventDefault();
      setHovered(nearest(event));
    },
    onClickCapture(event: MouseEvent<SVGGElement>) {
      if (!event.detail) return; // Keyboard and assistive activation use the focused button.
      event.stopPropagation();
      // Click coordinates can be rounded to a different star. Taps have no hover.
      const index = hovered ?? nearest(event);
      event.currentTarget.querySelectorAll<SVGGElement>('[role="button"]')[index]!.focus();
      onInspect(index);
    },
  };

  return (
    <g fill={NEUTRAL.bone} aria-label={PRINCE_COPY.pastRuns} {...pointer}>
      <StarGlow id={glowId} />
      {stars.map(({ run, x, y }, index) => {
        const label = PRINCE_COPY.star(index + 1, run.light);
        const arriving = run.id === arrivingRunId;
        const trigger = onInspect && svgDialogTrigger(label, () => onInspect(index));
        return (
          <g key={run.id} className={arriving ? "run-star-arrive" : undefined}
            aria-label={label} {...trigger} onPointerEnter={undefined} data-hovered={hovered === index || undefined}>
            <Star light={run.light} x={x} y={y} glowId={glowId} bloomId={arriving ? bloomId : undefined} />
            {trigger && <circle cx={x} cy={y} r={STYLE.ring.radius} fill="transparent" stroke="transparent"
              strokeWidth={STYLE.ring.hitStroke} vectorEffect="non-scaling-stroke" />}
            {trigger && !arriving && <circle className="star-highlight" data-inspection="ring"
              cx={x} cy={y} r={STYLE.ring.radius} fill="none" stroke={NEUTRAL.gold} opacity="0"
              strokeWidth={STYLE.ring.stroke} vectorEffect="non-scaling-stroke" />}
          </g>
        );
      })}
    </g>
  );
}
