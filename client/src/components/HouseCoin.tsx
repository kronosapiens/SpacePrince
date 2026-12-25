import { HOUSE_BORDER, HOUSE_NUMERAL, NODE_R } from "@/svg/map-style";
import { NEUTRAL } from "@/svg/palette";
import { useTuning } from "@/svg/tuning";

interface HouseCoinProps {
  /** The outline gains its colour and numeral on arrival. */
  house?: number;
  color: string;
  opacity?: number;
  fillOpacity?: number;
  strokeWidth?: number;
  guideId?: string;
}

/** Shared SVG geometry, centered at the origin in map units. */
export function HouseCoin({ house, color, opacity = 1, fillOpacity = opacity, strokeWidth = 1.8, guideId }: HouseCoinProps) {
  const { houseVesicaCircleCount: count, houseVesicaOffset: offset, houseVesicaStroke } = useTuning();
  return (
    <>
      <circle r={NODE_R} data-guide={guideId}
        fill={house ? color : NEUTRAL.void} fillOpacity={house ? fillOpacity : 1}
        stroke={color} strokeOpacity={opacity} strokeWidth={strokeWidth} />
      {/* The first circle sits straight up, so any count stays upright. */}
      <g fill="none" stroke={house ? NEUTRAL.void : color} strokeOpacity={opacity}
        strokeWidth={houseVesicaStroke} style={{ pointerEvents: "none" }}>
        {Array.from({ length: count }, (_, i) => {
          const angle = (i / count) * 2 * Math.PI;
          return <circle key={i} r={HOUSE_BORDER.rimR - offset}
            cx={offset * Math.sin(angle)} cy={-offset * Math.cos(angle)} />;
        })}
      </g>
      {house && <text textAnchor="middle" dominantBaseline="central"
        fontSize={HOUSE_NUMERAL.size} fill={NEUTRAL.void} fillOpacity={opacity}
        fontFamily="'Cormorant Garamond', Garamond, serif" fontWeight={700}
        style={{ pointerEvents: "none", userSelect: "none" }}>
        {romanHouse(house)}
      </text>}
    </>
  );
}

export function romanHouse(house: number): string {
  const numerals = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  return numerals[house - 1] ?? String(house);
}
