import { useMemo } from "react";
import { NODE_R } from "@/svg/map-style";
import { GUIDE_COPY } from "@/copy/exposition";
import { INSTRUCTION } from "@/copy/interface";
import { eligibleNext, TERMINAL_NODE_ID } from "@/game/map-gen";
import { TermText } from "@/components/TermText";
import { cardShape } from "@/components/chart-guide";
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
  /** The node whose card is pinned: the page turns from choosing a node to
   *  its card. */
  pinned: string | null;
  map: MapState;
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

/** The pinned card, and where the diagram marks a node's card as opening. */
const CARD = "node-card";
function slotAnchor(id: string) {
  return `card-slot-${id}`;
}

/** A circle of `NODE_REACH` map units around a node's disc. The disc's box
 *  excludes its stroke, so its width is exactly the disc's diameter. */
function nodeCircle(id: string, rects: GuideRects): GuideRect | null {
  const disc = rects[id];
  if (!disc) return null;
  const scale = disc.width / (2 * NODE_R);
  return circleRect(center(disc), NODE_REACH * scale);
}

export function MapGuide({ open, choosing, pinned, map, onOpen, onClose }: MapGuideProps) {
  const reachable = useMemo(
    () => eligibleNext(map.graph, map.currentNodeId, map.visitedNodeIds),
    [map],
  );

  const notes = useMemo<GuideNote[]>(() => {
    if (!choosing) return [];
    if (pinned) {
      const card = pinned === TERMINAL_NODE_ID ? COPY.card.crossing : COPY.card.kind;
      return [
        {
          key: "kind",
          anchor: CARD,
          placement: "bottom",
          label: card.label,
          body: <TermText text={card.body} />,
        },
      ];
    }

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
  }, [choosing, pinned, map, reachable]);

  const shapes = useMemo<GuideShapes>(() => {
    const slots = reachable.map(slotAnchor);
    return {
      // The diagram itself: nothing points at it, but observing it re-measures
      // every node when the map resizes.
      measure: ["map", ...slots],
      shape: (id, rects) => {
        if (id === CARD) return rects[id] ? cardShape(rects[id]) : undefined;
        const circle = id.startsWith("node-") ? nodeCircle(id, rects) : null;
        return circle ? { rect: circle, radius: circle.width / 2 } : undefined;
      },
      // A node under the pointer opens its card there. Once a card is pinned
      // no other opens, and the notes keep off the pinned one as it stands.
      avoid: (rects) => (pinned ? [] : slots.flatMap((id) => (rects[id] ? [rects[id]] : []))),
    };
  }, [reachable, pinned]);

  return (
    <GuideOverlay
      open={open}
      // One page per pinned node: pinning another moves the card, and a new
      // page is what makes the overlay measure it again.
      page={pinned ? `card-${pinned}` : "node"}
      label={INSTRUCTION.map.node}
      notes={notes}
      shapes={shapes}
      openLabel={COPY.open}
      closeLabel={COPY.close}
      onOpen={onOpen}
      onClose={onClose}
    />
  );
}
