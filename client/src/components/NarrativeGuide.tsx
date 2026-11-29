import { GUIDE_COPY } from "@/copy/guide";
import { INSTRUCTION } from "@/copy/instruction";
import type { PlanetName } from "@/game/types";
import { TermText } from "@/components/TermText";
import { chartGlyphs, chartShape, planetAnchor, PLANET_REACH, wheelOf } from "@/components/chart-guide";
import {
  boxShape,
  center,
  GuideOverlay,
  type GuideNote,
  type GuideOverview,
  type GuidePoint,
  type GuideRects,
  type GuideShapes,
  type GuideSize,
} from "@/components/GuideOverlay";

interface NarrativeGuideProps {
  open: boolean;
  /** The planets the selected option can fall on; null while an option is
   *  still to be chosen. */
  targets: PlanetName[] | null;
  onOpen: () => void;
  onClose: () => void;
}

const COPY = GUIDE_COPY.narrative;

/** The open space the overview sits in is bounded by the top of the screen,
 *  the chart's rim, the house coin and the scene's text. The box goes midway
 *  between the top of the screen and the text, and as far from the rim as from
 *  the coin. */
function placeOverview(rects: GuideRects, size: GuideSize): GuidePoint | undefined {
  const wheel = rects["wheel-self"];
  const coin = rects["narrative-coin"];
  const text = rects["narrative-text"];
  if (!wheel || !coin || !text) return undefined;
  const y = (text.y - size.height) / 2;
  // The box's lower-left corner is its nearest point to the rim. With the
  // corner `dy` below the chart's centre, its gap to the rim equals the box's
  // gap to the coin at one x: hypot(x - c.x, dy) - r = coin.x - (x + width).
  const c = center(wheel);
  const dy = y + size.height - c.y;
  const a = coin.x - size.width + wheel.width / 2;
  return { x: (a * a - c.x * c.x - dy * dy) / (2 * (a - c.x)), y };
}

/** What a house scene is, on both pages. */
const OVERVIEW: GuideOverview = {
  place: placeOverview,
  label: COPY.overview.label,
  body: <TermText text={COPY.overview.body} />,
};

const OPTION_NOTES: GuideNote[] = [
  {
    // Hovering an option previews it on the chart, so the planets stay clear.
    key: "choose",
    anchor: "narrative-options",
    spotlights: ["narrative-scene", "narrative-options", "wheel-self"],
    placement: "left",
    label: COPY.option.choose.label,
    body: <TermText text={COPY.option.choose.body} />,
  },
];

const SHAPES: GuideShapes = {
  measure: ["wheel-self", ...chartGlyphs("self"), "narrative-coin", "narrative-text"],
  shape: (id, rects) => {
    const chart = chartShape(id, rects, () => PLANET_REACH);
    if (chart) return chart;
    // The scene is what the choice turns on: no outline of its own, and the
    // note keeps off it.
    const scene = id === "narrative-scene" ? rects[id] : undefined;
    return scene ? { ...boxShape(scene), lift: true, obstacles: [scene] } : undefined;
  },
  // The note leaves the wheel by the planet's own side rather than crossing it.
  outwardFrom: (anchor, rects) => {
    const wheel = rects[wheelOf(anchor)];
    return wheel ? center(wheel) : undefined;
  },
};

export function NarrativeGuide({ open, targets, onOpen, onClose }: NarrativeGuideProps) {
  const step = targets ? "target" : "option";

  // Every planet that can take the choice is lit; the note hangs from the first.
  const notes: GuideNote[] = !targets ? OPTION_NOTES : targets[0] ? [{
    key: "planet",
    anchor: planetAnchor("self", targets[0]),
    spotlights: targets.map((planet) => planetAnchor("self", planet)),
    placement: "outward",
    label: COPY.target.planet.label,
    body: <TermText text={COPY.target.planet.body} />,
  }] : [];

  return (
    <GuideOverlay
      open={open}
      page={step}
      label={INSTRUCTION.narrative[step]}
      notes={notes}
      overview={OVERVIEW}
      // Choosing an option takes the whole screen: the scene, the options and
      // the chart they preview on. Only the planet page dims.
      dimmed={!!targets}
      shapes={SHAPES}
      openLabel={COPY.open}
      closeLabel={COPY.close}
      onOpen={onOpen}
      onClose={onClose}
    />
  );
}
