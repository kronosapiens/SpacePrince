// In map viewBox units; room round the outermost nodes for a ring and its glow.
export const MAP_PADDING = 60;

export const NODE_R = 28;

// The ring round a node in play: steady bone on the current node, breathing
// mist on each one that can be chosen. The stroke is the chart's heavy
// interaction ring scaled to the node's radius.
export const NODE_RING = {
  r: NODE_R + 6,
  stroke: 3,
} as const;

// The glow behind a node that can be chosen: how far it
// reaches from the node's centre, and its opacity there before the breath.
export const NODE_GLOW = {
  radius: 66,
  core: 1,
} as const;

// The encounter and gallery use the standalone coin size.
export const HOUSE_COIN_R = 26;

// The six circles always touch the rim. On arrival they expand to leave
// a clear centre of radius `rimR - 2 * offset` for the numeral.
export const HOUSE_VESICA = {
  rimInset: 2,
  circleCount: 6,
  rosetteStroke: 0.9,
  offset: 4,
  stroke: 0.5,
} as const;

// The house's Roman numeral on the coin.
export const HOUSE_NUMERAL = {
  size: 15,
} as const;

export const HOUSE_COIN_GLOW = {
  radius: 38,
  core: 0.65,
  mid: 0.32,
} as const;

export const LOT_STYLE = {
  stroke: 2.5,
  goldBand: 3.75,
  spiritRadius: NODE_R / 2,
} as const;

// The card beside a reachable node (MapNodeCard). It wears the planet panel's
// type, which is sized in chart units, and a map unit renders larger than a
// chart unit, so `scale` brings the card's type to the panel's size at
// 1440×900. `width` and `height` are in the card's own units, before the
// scale; `gap` is map units from the disc's rim to the card's near edge, clear of
// the ring the map guide draws round a node.
export const NODE_CARD = {
  scale: 0.88,
  width: 276,
  gap: 20,
  height: 64,
} as const;
