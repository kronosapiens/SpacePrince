import { HOUSE_COIN_R, HOUSE_NUMERAL, HOUSE_VESICA } from "@/svg/map-style";
import { NEUTRAL } from "@/svg/palette";
import { useTuning } from "@/svg/tuning";

interface HouseCoinProps {
  /** The numeral appears on arrival. */
  house?: number;
  radius?: number;
  color: string;
  fillOpacity?: number;
  strokeWidth?: number;
  guideId?: string;
}

/** Shared SVG geometry, centered at the origin in map units. */
export function HouseCoin({ house, radius = HOUSE_COIN_R, color, fillOpacity = 1, strokeWidth = 1.8, guideId }: HouseCoinProps) {
  const { houseVesicaCircleCount: count, houseVesicaOffset, houseVesicaStroke } = useTuning();
  const rimR = radius - HOUSE_VESICA.rimInset;
  // At half the rim radius each circle passes through the centre of the coin.
  const offset = house ? houseVesicaOffset : rimR / 2;
  const stroke = house ? houseVesicaStroke : HOUSE_VESICA.rosetteStroke;
  return (
    <>
      <circle r={radius} data-guide={guideId}
        fill={color} fillOpacity={fillOpacity} stroke={color} strokeWidth={strokeWidth} />
      {/* The first circle sits straight up, so any count stays upright. */}
      <g fill="none" stroke={NEUTRAL.void} strokeWidth={stroke} style={{ pointerEvents: "none" }}>
        {Array.from({ length: count }, (_, i) => {
          const angle = (i / count) * 2 * Math.PI;
          return <circle key={i} r={rimR - offset}
            cx={offset * Math.sin(angle)} cy={-offset * Math.cos(angle)} />;
        })}
      </g>
      {house && <text textAnchor="middle" dominantBaseline="central"
        fontSize={HOUSE_NUMERAL.size} fill={NEUTRAL.void}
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
