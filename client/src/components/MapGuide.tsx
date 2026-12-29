import { useMemo } from "react";
import { NODE_R } from "@/svg/map-style";
import { GUIDE_COPY, GUIDE_LABEL } from "@/copy/exposition";
import { eligibleNext } from "@/game/map-gen";
import { TermText } from "@/components/TermText";
import {
  center,
  circleRect,
  GuideOverlay,
  type GuideNote,
  type GuideShapes,
} from "@/components/GuideOverlay";
import type { MapState } from "@/game/types";

interface MapGuideProps {
  open: boolean;
  /** The map is waiting on the player's choice; otherwise the page clears. */
  choosing: boolean;
  map: MapState;
  onOpen: () => void;
  onClose: () => void;
}

const COPY = GUIDE_COPY.map;

/** Measure the disc itself so the guide ring stays still as the halo breathes. */
const NODE_REACH = 40;

function nodeAnchor(id: string) {
  return `node-${id}`;
}

const shapes: GuideShapes = {
  // Re-measure the nodes when the diagram resizes.
  measure: ["map"],
  shape: (id, rects) => {
    const disc = rects[id];
    if (!disc || !id.startsWith("node-")) return;
    const radius = NODE_REACH * disc.width / (2 * NODE_R);
    return { rect: circleRect(center(disc), radius), radius };
  },
};

export function MapGuide({ open, choosing, map, onOpen, onClose }: MapGuideProps) {
  const notes = useMemo<GuideNote[]>(() => {
    if (!choosing) return [];

    const mapNotes: GuideNote[] = [
      {
        key: "here",
        anchor: nodeAnchor(map.currentNodeId),
        placement: "right",
        label: COPY.node.here.label,
        body: <TermText text={COPY.node.here.body} />,
      },
    ];
    // Every stop the player can travel to is lit; the note hangs from the first.
    const reachable = eligibleNext(map.graph, map.currentNodeId, map.visitedNodeIds);
    if (reachable[0]) {
      mapNotes.push({
        key: "reachable",
        anchor: nodeAnchor(reachable[0]),
        spotlights: reachable.map(nodeAnchor),
        placement: "right",
        label: COPY.node.reachable.label,
        body: <TermText text={COPY.node.reachable.body} />,
      });
    }
    return mapNotes;
  }, [choosing, map]);

  return (
    <GuideOverlay
      open={open}
      page="node"
      label={GUIDE_LABEL.map}
      notes={notes}
      shapes={shapes}
      openLabel={COPY.open}
      closeLabel={COPY.close}
      onOpen={onOpen}
      onClose={onClose}
    />
  );
}
