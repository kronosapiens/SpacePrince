import { GUIDE_COPY, GUIDE_LABEL } from "@/copy/exposition";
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
  step: keyof typeof GUIDE_LABEL.narrative;
  targets: PlanetName[];
  onOpen: () => void;
  onClose: () => void;
}

const COPY = GUIDE_COPY.narrative;

function placeOverview(rects: GuideRects, size: GuideSize): GuidePoint | undefined {
  const scene = rects["narrative-scene"];
  if (!scene) return undefined;
  return { x: center(scene).x - size.width / 2, y: (scene.y - size.height) / 2 };
}

const SHAPES: GuideShapes = {
  measure: ["wheel-self", "narrative-scene"],
  shape: (id, rects) => chartShape(id, rects, () => PLANET_REACH),
};

export function NarrativeGuide({ open, step, targets, onOpen, onClose }: NarrativeGuideProps) {
  const note = COPY[step];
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
      label={GUIDE_LABEL.narrative[step]}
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
