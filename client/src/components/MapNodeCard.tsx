import type { CSSProperties } from "react";
import { playFocusSound, playHoverSound } from "@/audio/interaction";
import { MAP_COPY } from "@/copy/interface";
import { NODE_CARD, NODE_R } from "@/svg/map-style";
import type { PositionedNode } from "@/game/map-gen";

interface MapNodeCardProps {
  node: PositionedNode;
  kind: keyof typeof MAP_COPY.kind;
  /** The node's colour. */
  color: string;
  /** Given once the card is pinned: the card gains the button that enters the node. */
  onEnter?: () => void;
}

/** Where a node's card sits: outward from a side pillar, and to the left of a
 *  centre node. `box` is the pinned card's, in the card's own units. */
function cardFrame(node: PositionedNode) {
  const side = node.pillar === "R" ? 1 : -1;
  const { height, width } = NODE_CARD;
  return {
    transform: `translate(${node.x + side * (NODE_R + NODE_CARD.gap)}, ${node.y}) scale(${NODE_CARD.scale})`,
    box: { x: side > 0 ? 0 : -width, y: -height / 2, width, height },
  };
}

/** The place a node's card opens, marked for the map guide, which keeps its
 *  notes off it. */
export function MapNodeCardSlot({ node }: Pick<MapNodeCardProps, "node">) {
  const { transform, box } = cardFrame(node);
  return (
    <g transform={transform}>
      <rect data-guide={`card-slot-${node.id}`} {...box} fill="none" pointerEvents="none" />
    </g>
  );
}

/** The card beside a reachable node. An HTML card in a `<foreignObject>` wearing the planet panel's
 *  classes (PlanetStatsPanel), so the two are one kind of thing. */
export function MapNodeCard({ node, kind, color, onEnter }: MapNodeCardProps) {
  const { transform, box } = cardFrame(node);
  return (
    <g transform={transform}>
      <foreignObject className="map-node-fo" {...box}>
        {/* Pinned, the card is what the map guide's second page points at. */}
        <div className={`ps-card map-node-card${onEnter ? " is-pinned" : ""}`}
          data-guide={onEnter ? "node-card" : undefined}
          onClick={(e) => e.stopPropagation()}>
          <div className="ps-content">
            <div className="ps-title">
              <div className="map-node-kind">{MAP_COPY.kind[kind]}</div>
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
