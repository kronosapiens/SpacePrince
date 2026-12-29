import { MAP_COPY } from "@/copy/interface";
import { NODE_CARD, NODE_R } from "@/svg/map-style";
import type { PositionedNode } from "@/game/map-gen";

interface MapNodeCardProps {
  node: PositionedNode;
  kind?: keyof typeof MAP_COPY.kind;
}

/** Keep each reachable node's card slot measurable so the map guide can
 *  leave room for the preview before the player hovers or focuses it. */
export function MapNodeCard({ node, kind }: MapNodeCardProps) {
  const side = node.pillar === "R" ? 1 : -1;
  const { height, width, gap, scale } = NODE_CARD;
  return (
    <foreignObject
      data-guide={`card-slot-${node.id}`}
      transform={`translate(${node.x + side * (NODE_R + gap)}, ${node.y}) scale(${scale})`}
      x={side > 0 ? 0 : -width} y={-height / 2} width={width} height={height}
      pointerEvents="none" aria-hidden
    >
      {kind && <div className="ps-card ps-title map-node-card">{MAP_COPY.kind[kind]}</div>}
    </foreignObject>
  );
}
