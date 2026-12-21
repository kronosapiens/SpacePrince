// In map viewBox units; room round the outermost nodes for a ring and its glow.
export const MAP_PADDING = 60;

export const NODE_R = 26;

// The ring round a node in play: steady bone on the current node, breathing
// mist on each one that can be chosen. The stroke is the chart's heavy
// interaction ring scaled to the node's radius.
export const NODE_RING = {
  r: NODE_R + 6,
  stroke: 3,
} as const;

// The glow behind a node that can be chosen, in the ruler's colour: how far it
// reaches from the node's centre, and its opacity there before the breath.
export const NODE_GLOW = {
  radius: 66,
  core: 1,
} as const;

// Inner ring inside the house node's 26-unit disc.
export const HOUSE_BORDER = {
  rimR: 24,
  stroke: 1,
} as const;

// The vesica of the chart's ground, engraved on the house coin. Each circle's
// far edge lands on `HOUSE_BORDER.rimR`, so the offset alone sets the width of
// the band and the clear centre it leaves the numeral (`rimR - 2 * offset`).
// 3.5 is the widest band the widest numeral, VIII, still sits inside.
export const HOUSE_VESICA = {
  circleCount: 6,
  offset: 3.5,
  stroke: 0.5,
} as const;

// The house's Roman numeral on the coin.
export const HOUSE_NUMERAL = {
  size: 19,
} as const;

export const HOUSE_COIN_GLOW = {
  radius: 38,
  core: 0.65,
  mid: 0.32,
} as const;

export const LOT_STYLE = {
  stroke: 2.5,
  goldBand: 3.75,
  spiritRadius: 13,
} as const;

// The card beside a reachable node (MapNodeCard). It wears the planet panel's
// type, which is sized in chart units, and a map unit renders larger than a
// chart unit, so `scale` brings the card's type to the panel's size at
// 1440×900. `width` and `height` are in the card's own units, before the
// scale; `gap` is map units from the disc's rim to the card's near edge, clear of
// the ring the map guide draws round a node.
// `height` is the pinned card's, by kind of encounter: it fixes the card's top,
// so pinning grows the card downward.
export const NODE_CARD = {
  scale: 0.88,
  width: 276,
  gap: 20,
  height: { relational: 180, narrative: 198, crossing: 144 },
} as const;
