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
  type GuideRect,
  type GuideRects,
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

/** A circle of `NODE_REACH` map units around a node's disc. The disc's box
 *  excludes its stroke, so its width is exactly the disc's diameter. */
function nodeCircle(id: string, rects: GuideRects): GuideRect | null {
  const disc = rects[id];
  if (!disc) return null;
  const scale = disc.width / (2 * NODE_R);
  return circleRect(center(disc), NODE_REACH * scale);
}

export function MapGuide({ open, choosing, map, onOpen, onClose }: MapGuideProps) {
  const reachable = useMemo(
    () => eligibleNext(map.graph, map.currentNodeId, map.visitedNodeIds),
    [map],
  );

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
  }, [choosing, map, reachable]);

  const shapes = useMemo<GuideShapes>(() => {
    const slots = reachable.map((id) => `card-slot-${id}`);
    return {
      // The diagram itself: nothing points at it, but observing it re-measures
      // every node when the map resizes.
      measure: ["map", ...slots],
      shape: (id, rects) => {
        const circle = id.startsWith("node-") ? nodeCircle(id, rects) : null;
        return circle ? { rect: circle, radius: circle.width / 2 } : undefined;
      },
      avoid: (rects) => slots.flatMap((id) => (rects[id] ? [rects[id]] : [])),
    };
  }, [reachable]);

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
