import type { ReactElement } from "react";
import { MARK, type Achievement } from "@/data/achievements";
import { NEUTRAL } from "@/svg/palette";
import { ACHIEVEMENT_STYLE as STYLE } from "@/svg/prince-style";

function dot(x = 0, y = 0, r = 2.25) {
  return <circle cx={x} cy={y} r={r} fill="currentColor" stroke="none" />;
}

function polygon(sides: number, radius: number, step = 1) {
  const points = Array.from({ length: sides }, (_, i) => {
    const angle = (360 * i * step / sides - 90) * Math.PI / 180;
    return `${radius * Math.cos(angle)},${radius * Math.sin(angle)}`;
  });
  return <polygon points={points.join(" ")} />;
}

function around(count: number, motif: ReactElement) {
  return Array.from({ length: count }, (_, i) => (
    <g key={i} transform={`rotate(${360 * i / count})`}>{motif}</g>
  ));
}

const GLYPHS: Record<Achievement["id"], ReactElement> = {
  [MARK.firstSteps]: <><path d="M-13 10H-5V3H3V-4H12" />{dot(8, -10, 2.5)}</>,
  [MARK.seven]: <>{polygon(7, 14.5, 2)}{dot(0, 0, 1.8)}</>,
  [MARK.farShore]: <path d="M-14 2H14M-9 2A9 9 0 0 1 9 2M-9 7H9M-4 12H4M0-14V-11" />,
  [MARK.lastEmber]: <><path d="M-11 0A11 11 0 1 0 11 0M-6-1 0-14 6-1" />{dot(0, 1, 3.2)}</>,
  [MARK.unscathed]: <>{polygon(6, 14)}<path d="M0-14V14M-12-7 0 0 12-7" /></>,
  [MARK.brightestStar]: <path d="M0-16 3-3 13 0 3 3 0 16-3 3-13 0-3-3Z M-9-9-7-7M9-9 7-7M-9 9-7 7M9 9 7 7" />,

  [MARK.hardKindness]: <><circle r="10.5" /><path d="M-10 12 10-12 M-9-4H-2M-5.5-7.5V-.5M2.5 4H8.5" /></>,
  [MARK.wholeChoir]: <>{around(7, <><path d="M-5-3A5 5 0 0 1 5-3" />{dot(0, -12.5, 1.65)}</>)}{dot()}</>,
  [MARK.perfectAccord]: <><circle cx="-5" r="8.5" /><circle cx="5" r="8.5" /><path d="M0-12V12" /></>,
  [MARK.sevenVoices]: <path d="M-12-3V3M-8-8V8M-4-5V5M0-13V13M4-5V5M8-8V8M12-3V3" />,
  [MARK.reaper]: <>
    <path d="M-7 14V-12A18 18 0 0 1 13 1A24 24 0 0 0-7-5" />
    {dot(-1, 3, 1.8)}{dot(5, 4, 1.8)}{dot(11, 6, 1.8)}
  </>,
  [MARK.changeOfHeart]: <path d="M-10-11H10L-10 11H10ZM-5 5.5H5" />,

  [MARK.zodiac]: <><circle r="10" />{around(12, <path d="M0-14V-10" />)}{dot()}</>,
  [MARK.musicOfTheSpheres]: <><circle r="6" /><circle r="13" />{dot()}{dot(0, -6, 2.3)}{dot(10, 8.3, 2.3)}</>,
  [MARK.festival]: <>
    <path d="M0 12 A14 14 0 0 0-12-1M0 12 A14 14 0 0 1 12-1M0 12V-7" />
    {dot(-11, -6)}{dot(11, -6)}{dot(0, -12)}
  </>,
  [MARK.longWayHome]: <><path d="M-12 10H6A5 5 0 0 0 6 0H-6A5 5 0 0 1-6-10H12" />{dot(-12, 10)}{dot(12, -10)}</>,
  [MARK.treeOfLife]: <>
    <path strokeWidth="1.25" d="M0-14 9-10V5L0 14-9 5V-10ZM-9-10H9M0-14V14M-9-3 9 5M9-3-9 5M-9 5 0 8 9 5" />
    {dot(0, -14, 2.1)}{dot(-9, -10, 2.1)}{dot(9, -10, 2.1)}{dot(-9, -3, 2.1)}{dot(9, -3, 2.1)}
    {dot(0, 1, 2.1)}{dot(-9, 5, 2.1)}{dot(9, 5, 2.1)}{dot(0, 8, 2.1)}{dot(0, 14, 2.1)}
  </>,
  [MARK.philosophersStone]: <><circle r="14" />{polygon(3, 14)}<path d="M-5-3H5V7H-5Z" /></>,

  [MARK.ascetic]: <><path d="M-13-1H13A13 13 0 0 1-13-1ZM-6 12H6" /><circle cy="-9" r="3" /></>,
  [MARK.pacifist]: <path d="M-10 12 8-10M-5 6Q-14 4-12-5Q-4-1-5 6ZM-5 6Q3 0 10 5Q3 11-5 6ZM0 0Q-6-7-2-13Q4-6 0 0ZM1-1Q6-9 14-5Q10 1 1-1Z" />,
  [MARK.conqueror]: <>
    <path d="M-12-5 -8 7H8L12-5 5 0 0-10-5 0ZM-7 12H7" />
    {dot(0, -14, 1.7)}{dot(-12, -9, 1.7)}{dot(12, -9, 1.7)}
  </>,
  [MARK.hermit]: <><path d="M-8-5 0-14 8-5ZM-6-5V9H6V-5M-9 12H9" />{dot(0, 2, 2.6)}</>,
  [MARK.devotee]: <><path d="M-12-4A12 12 0 0 0 12-4M-8 12H8M0 8V12" /><circle cy="-6" r="4" /></>,
  [MARK.shepherd]: <><path d="M-3 14V-6A7 7 0 1 1 7 0" />{dot(4, -6)}<path d="M-12-4A16 16 0 0 0 12 10" /></>,
};

export function AchievementGlyph({ id, earned }: { id: Achievement["id"]; earned: boolean }) {
  return (
    <g color={earned ? NEUTRAL.bone : NEUTRAL.mist} opacity={earned ? STYLE.markOpacity : STYLE.engravedOpacity}
      fill="none" stroke="currentColor" strokeWidth={STYLE.glyphStroke} strokeLinecap="round"
      strokeLinejoin="round" transform={`scale(${STYLE.glyphScale})`}>
      {GLYPHS[id]}
    </g>
  );
}
