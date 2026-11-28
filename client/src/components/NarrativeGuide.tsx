import { GUIDE_COPY } from "@/copy/guide";
import { INSTRUCTION } from "@/copy/instruction";
import type { PlanetName } from "@/game/types";
import { TermText } from "@/components/TermText";
import { chartGlyphs, chartShape, planetAnchor, PLANET_REACH, wheelOf } from "@/components/chart-guide";
import { center, GuideOverlay, type GuideNote, type GuideShapes } from "@/components/GuideOverlay";

interface NarrativeGuideProps {
  open: boolean;
  /** The planets the selected option can fall on; null while an option is
   *  still to be chosen. */
  targets: PlanetName[] | null;
  onOpen: () => void;
  onClose: () => void;
}

const COPY = GUIDE_COPY.narrative;

const OPTION_NOTES: GuideNote[] = [
  {
    // The whole scene, so the note keeps off the text the choice turns on.
    key: "house",
    anchor: "narrative-scene",
    placement: "left",
    label: COPY.option.house.label,
    body: <TermText text={COPY.option.house.body} />,
  },
  {
    // Hovering an option previews it on the chart, so the planets stay clear.
    key: "choose",
    anchor: "narrative-options",
    spotlights: ["narrative-options", "wheel-self"],
    placement: "left",
    label: COPY.option.choose.label,
    body: <TermText text={COPY.option.choose.body} />,
  },
];

const SHAPES: GuideShapes = {
  measure: ["wheel-self", ...chartGlyphs("self")],
  shape: (id, rects) => chartShape(id, rects, () => PLANET_REACH),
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
      shapes={SHAPES}
      openLabel={COPY.open}
      closeLabel={COPY.close}
      onOpen={onOpen}
      onClose={onClose}
    />
  );
}
