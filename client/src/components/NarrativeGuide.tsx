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
  step: keyof typeof INSTRUCTION.narrative;
  targets: PlanetName[];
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
  if (!wheel?.width || !coin || !text) return undefined;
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

export function NarrativeGuide({ open, step, targets, onOpen, onClose }: NarrativeGuideProps) {
  const planets = targets.map((p) => planetAnchor("self", p));
  // Keep exchange guidance above the scene, clear of both planets and their terms.
  const overview: GuideOverview = step === "option" || step === "target" ? OVERVIEW : {
    place: placeOverview,
    label: COPY[step].label,
    body: <TermText text={COPY[step].body} />,
    spotlights: step === "exchange" ? ["narrative-options"] : step === "ready" ? ["narrative-continue"] : planets,
  };
  const notes: GuideNote[] = step === "option" ? OPTION_NOTES : step === "target" && planets[0] ? [{
    key: "planet",
    anchor: planets[0],
    spotlights: planets,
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
      overview={overview}
      // An exchange keeps the gains and costs in view as the pair is chosen.
      dimmed={step === "target"}
      shapes={SHAPES}
      openLabel={COPY.open}
      closeLabel={COPY.close}
      onOpen={onOpen}
      onClose={onClose}
    />
  );
}
