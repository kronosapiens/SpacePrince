// In map viewBox units; clears the current node's 55-unit halo at full breath.
export const MAP_PADDING = 60;

export const NODE_R = 22;

// Inner ring inside the house node's 22-unit disc.
export const HOUSE_BORDER = {
  rimR: 20,
  stroke: 1,
} as const;

export const HOUSE_COIN_GLOW = {
  radius: 32,
  core: 0.65,
  mid: 0.32,
} as const;

export const FORTUNE_STYLE = {
  stroke: HOUSE_BORDER.stroke,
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
  height: { relational: 180, narrative: 198 },
} as const;
