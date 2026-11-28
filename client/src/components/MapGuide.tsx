import { useMemo } from "react";
import { NODE_R } from "@/svg/map-style";
import { GUIDE_COPY } from "@/copy/guide";
import { INSTRUCTION } from "@/copy/instruction";
import { nodeRuler } from "@/game/map-content";
import { eligibleNext, TERMINAL_NODE_ID } from "@/game/map-gen";
import { planetName, TermText } from "@/components/TermText";
import {
  center,
  circleRect,
  GuideOverlay,
  type GuideNote,
  type GuideRect,
  type GuideRects,
  type GuideShapes,
} from "@/components/GuideOverlay";
import type { MapState, PlanetName } from "@/game/types";

interface MapGuideProps {
  open: boolean;
  /** The map is waiting on the player's choice; otherwise the page clears. */
  choosing: boolean;
  map: MapState;
  unlockedPlanets: PlanetName[];
  onOpen: () => void;
  onClose: () => void;
}

const COPY = GUIDE_COPY.map;

/** Node rings are sized in the map's own units around the measured disc, not
 *  around the group — the halo and invite ring around it breathe, and a ring
 *  that followed them would too. Past the invite ring (28 + its 3 stroke) and
 *  the tap-preview ring (32 + 1.2), inside the current node's halo (55). */
const NODE_REACH = 40;

function nodeAnchor(id: string) {
  return `node-${id}`;
}

/** A circle of `NODE_REACH` map units around a node's disc. The disc's box
 *  excludes its stroke, so its width is exactly the disc's diameter. */
function nodeCircle(id: string, rects: GuideRects): GuideRect | null {
  const disc = rects[id];
  if (!disc) return null;
  const scale = disc.width / (2 * NODE_R);
  return circleRect(center(disc), NODE_REACH * scale);
}

const SHAPES: GuideShapes = {
  // The diagram itself: nothing points at it, but observing it re-measures
  // every node when the map resizes.
  measure: ["map"],
  shape: (id, rects) => {
    const circle = id.startsWith("node-") ? nodeCircle(id, rects) : null;
    return circle ? { rect: circle, radius: circle.width / 2 } : undefined;
  },
};

export function MapGuide({ open, choosing, map, unlockedPlanets, onOpen, onClose }: MapGuideProps) {
  const notes = useMemo<GuideNote[]>(() => {
    if (!choosing) return [];
    const reachable = eligibleNext(map.graph, map.currentNodeId, map.visitedNodeIds);
    // The crossing has its own note, so the other two take their example
    // from the rest.
    const stops = reachable.filter((id) => id !== TERMINAL_NODE_ID);

    const mapNotes: GuideNote[] = [
      {
        key: "here",
        anchor: nodeAnchor(map.currentNodeId),
        placement: "right",
        label: COPY.node.here.label,
        body: <TermText text={COPY.node.here.body} />,
      },
    ];
    const relationalId = stops.find((id) => map.rolledNodes[id]?.kind === "relational");
    const relational = relationalId ? map.rolledNodes[relationalId] : undefined;
    if (relationalId && relational?.kind === "relational") {
      const ruler = nodeRuler(relational, unlockedPlanets);
      mapNotes.push({
        key: "encounter",
        anchor: nodeAnchor(relationalId),
        placement: "right",
        label: COPY.node.encounter.label,
        body: <TermText text={COPY.node.encounter.body} vars={{ ruler: planetName(ruler) }} />,
      });
    }
    const houseId = stops.find((id) => map.rolledNodes[id]?.kind === "narrative");
    if (houseId) {
      mapNotes.push({
        key: "house",
        anchor: nodeAnchor(houseId),
        placement: "right",
        label: COPY.node.house.label,
        body: <TermText text={COPY.node.house.body} />,
      });
    }
    if (reachable.includes(TERMINAL_NODE_ID)) {
      mapNotes.push({
        key: "crossing",
        anchor: nodeAnchor(TERMINAL_NODE_ID),
        placement: "right",
        label: COPY.node.crossing.label,
        body: <TermText text={COPY.node.crossing.body} />,
      });
    }
    return mapNotes;
  }, [choosing, map, unlockedPlanets]);

  return (
    <GuideOverlay
      open={open}
      page="node"
      label={INSTRUCTION.map.node}
      notes={notes}
      shapes={SHAPES}
      openLabel={COPY.open}
      closeLabel={COPY.close}
      onOpen={onOpen}
      onClose={onClose}
    />
  );
}
