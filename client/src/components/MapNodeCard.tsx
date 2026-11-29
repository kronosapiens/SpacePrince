import type { CSSProperties } from "react";
import { playFocusSound, playHoverSound } from "@/audio/interaction";
import { MAP_COPY } from "@/copy/map";
import { HOUSE_NAMES } from "@/copy/narrative";
import { HOUSES } from "@/data/houses";
import { NODE_CARD, NODE_R } from "@/svg/map-style";
import type { PositionedNode } from "@/game/map-gen";
import type { NodeContent, PlanetName } from "@/game/types";

interface MapNodeCardProps {
  node: PositionedNode;
  content: NodeContent;
  /** A relational encounter's ruler as it stands. */
  ruler: PlanetName | null;
  /** The node's colour. */
  color: string;
  /** Given once the card is pinned: the card gains the button that enters the node. */
  onEnter?: () => void;
}

/** Where a node's card sits: outward from a side pillar, and to the left of a
 *  centre node. `box` is the pinned card's, in the card's own units. */
function cardFrame(node: PositionedNode, kind: NodeContent["kind"]) {
  const side = node.pillar === "R" ? 1 : -1;
  const height = NODE_CARD.height[kind];
  return {
    transform: `translate(${node.x + side * (NODE_R + NODE_CARD.gap)}, ${node.y}) scale(${NODE_CARD.scale})`,
    box: { x: side > 0 ? 0 : -NODE_CARD.width, y: -height / 2, width: NODE_CARD.width, height },
  };
}

/** The place a node's card opens, marked for the map guide, which keeps its
 *  notes off it. */
export function MapNodeCardSlot({ node, content }: Pick<MapNodeCardProps, "node" | "content">) {
  const { transform, box } = cardFrame(node, content.kind);
  return (
    <g transform={transform}>
      <rect data-guide={`card-slot-${node.id}`} {...box} fill="none" pointerEvents="none" />
    </g>
  );
}

/** The card beside a reachable node: the kind of encounter, and its ruler or
 *  its house. An HTML card in a `<foreignObject>` wearing the planet panel's
 *  classes (PlanetStatsPanel), so the two are one kind of thing. */
export function MapNodeCard({ node, content, ruler, color, onEnter }: MapNodeCardProps) {
  const { transform, box } = cardFrame(node, content.kind);
  const house = content.kind === "narrative" ? HOUSES[content.house - 1]! : null;
  return (
    <g transform={transform}>
      <foreignObject className="map-node-fo" {...box}>
        {/* Pinned, the card is what the map guide's second page points at. */}
        <div className={`ps-card map-node-card${onEnter ? " is-pinned" : ""}`}
          data-guide={onEnter ? "node-card" : undefined}
          onClick={(e) => e.stopPropagation()}>
          <div className="ps-content">
            <div className="ps-title">
              <div className="map-node-kind">{MAP_COPY.kind[content.kind]}</div>
              {house ? (
                <>
                  <div className="map-node-house">{HOUSE_NAMES[house.num - 1]}</div>
                  <div className="map-node-gloss">{house.gloss}</div>
                </>
              ) : (
                <div className="ps-name" style={{ color }}>{ruler?.toUpperCase()}</div>
              )}
            </div>
            {onEnter && (
              <div className="ps-actions">
                <button
                  type="button"
                  className="ps-action"
                  style={{ "--vc": color } as CSSProperties}
                  onPointerEnter={playHoverSound}
                  onFocus={playFocusSound}
                  onClick={(e) => {
                    e.stopPropagation();
                    onEnter();
                  }}
                >
                  {MAP_COPY.enter}
                </button>
              </div>
            )}
          </div>
        </div>
      </foreignObject>
    </g>
  );
}
