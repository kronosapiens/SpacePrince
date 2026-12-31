import { PRINCE_CHART_INSET } from "./viewbox";

const wheelRadius = 400 - PRINCE_CHART_INSET;

// Extend into the corners with the same clearance from the frame and wheel.
const spandrelRadius = wheelRadius + PRINCE_CHART_INSET;
export const SPANDREL = {
  left: PRINCE_CHART_INSET,
  right: 800 - PRINCE_CHART_INSET,
  top: PRINCE_CHART_INSET,
  bottom: 500 - Math.sqrt(spandrelRadius ** 2 - wheelRadius ** 2),
  centerX: 400,
  centerY: 500,
  radius: spandrelRadius,
} as const;

const { left, right, top, bottom, radius } = SPANDREL;
export const SPANDREL_PATH = `M ${left} ${top} H ${right} V ${bottom}
  A ${radius} ${radius} 0 0 0 ${left} ${bottom} Z`;

// Precomputed centre-out boundaries for the 16-unit inset, mirrored left/right.
// The common area is solved so 22 rectangles span 384 units, each with its
// lower inner corner on the arc. Placement needs no curve calculations.
export const STAR_RECTANGLES = (() => {
  const area = 2698.8783482696153;
  const edges = [
    0, 32.12950414606685, 63.77213763411504, 94.0570294236742,
    122.4019339542582, 148.5568929553046, 172.5235796735776,
    194.4445999034985, 214.51937392357868, 232.9557673590645,
    249.9473682472838, 265.6652081126704, 280.2565089417151,
    293.8464024413207, 306.5406289698356, 318.42831462984344,
    329.58445742091493, 340.07199470150664, 349.9434188965175,
    359.2419247771066, 368.00203072334295, 376.249493129104, 384,
  ];
  return edges.slice(1).flatMap((edge, index) => {
    const inner = edges[index]!;
    const width = edge - inner;
    const rectangle = { x: SPANDREL.centerX + inner, y: SPANDREL.top, width, height: area / width };
    return [rectangle, { ...rectangle, x: SPANDREL.centerX - edge }];
  });
})();

export const STAR_STYLE = {
  minOpacity: 0.1,
  lightScale: 256,
  core: { radius: 1.4, growth: 0.38 },
  glow: {
    radius: 2, growth: 6, innerScale: 0.45, innerOpacity: 0.48,
    stops: [
      [0, 1], [0.09, 0.81], [0.18, 0.51], [0.3, 0.265],
      [0.46, 0.112], [0.68, 0.034], [0.85, 0.008], [1, 0],
    ],
  },
  inspectionScale: 2.05,
  /** The arrival starts with a visible point even at zero Light. */
  bloom: { radius: 23, growth: 10, coreRadius: 2.25, coreGrowth: 0.6 },
  /** Stars sit at least 16 units inside the artwork. Both strokes use screen pixels. */
  ring: { radius: 14, stroke: 1, hitStroke: 24 },
} as const;

/** Prince artwork units (800 × 1000), separate from the chart's stroke scale. */
export const ACHIEVEMENT_STYLE = {
  side: 72,
  unearnedStroke: 1.18,
  unearnedOpacity: 0.31,
  outlineStroke: 1.22,
  outlineOpacity: 0.56,
  fillOpacity: 0.062,
  glyphStroke: 2,
  glyphScale: 0.97,
  engravedOpacity: 0.4,
  markOpacity: 0.92,
} as const;

// Triangle centroids and tip directions, in achievement ID order.
export const ACHIEVEMENT_SLOTS: readonly (readonly [x: number, y: number, tip: "up" | "down"])[] = [
  [112, 935.4308, "down"], [148, 956.2154, "up"], [184, 935.4308, "down"],
  [220, 956.2154, "up"], [76, 873.077, "down"], [292, 956.2154, "up"],
  [328, 935.4308, "down"], [364, 956.2154, "up"], [76, 831.5077, "up"],
  [112, 893.8616, "up"], [76, 956.2154, "up"], [256, 935.4308, "down"],
  [688, 935.4308, "down"], [652, 956.2154, "up"], [616, 935.4308, "down"],
  [580, 956.2154, "up"], [544, 935.4308, "down"], [508, 956.2154, "up"],
  [472, 935.4308, "down"], [724, 873.077, "down"], [724, 956.2154, "up"],
  [688, 893.8616, "up"], [724, 831.5077, "up"], [436, 956.2154, "up"],
];

