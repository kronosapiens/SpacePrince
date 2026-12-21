import { GUIDE_COPY } from "@/copy/guide";
import { INSTRUCTION } from "@/copy/instruction";
import type { PlanetName } from "@/game/types";
import { TermText } from "@/components/TermText";
import { chartShape, planetAnchor, PLANET_REACH } from "@/components/chart-guide";
import {
  center,
  GuideOverlay,
  type GuideOverview,
  type GuidePoint,
  type GuideRects,
  type GuideShapes,
  type GuideSize,
} from "@/components/GuideOverlay";

interface NarrativeGuideProps {
  open: boolean;
  house: number;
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

const SHAPES: GuideShapes = {
  measure: ["wheel-self", "narrative-coin", "narrative-text"],
  shape: (id, rects) => chartShape(id, rects, () => PLANET_REACH),
};

export function NarrativeGuide({ open, step, house, targets, onOpen, onClose }: NarrativeGuideProps) {
  const pair = house === 3 ? COPY.communication : house === 4 ? COPY.home
    : house === 7 ? COPY.relationships : COPY.transformation;
  const note = step === "first" || step === "second" ? pair[step] : COPY[step];
  // Keep guidance above the scene, clear of both planets and their terms.
  const overview: GuideOverview = {
    place: placeOverview,
    label: note.label,
    body: <TermText text={note.body} />,
    spotlights: step === "exchange" ? ["narrative-options"] : step === "ready" ? ["narrative-continue"]
      : targets.map((p) => planetAnchor("self", p)),
  };

  return (
    <GuideOverlay
      open={open}
      page={step}
      label={INSTRUCTION.narrative[step]}
      notes={[]}
      overview={overview}
      dimmed={false}
      shapes={SHAPES}
      openLabel={COPY.open}
      closeLabel={COPY.close}
      onOpen={onOpen}
      onClose={onClose}
    />
  );
}
