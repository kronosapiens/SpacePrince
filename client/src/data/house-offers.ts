import type { Exchange, Option } from "@/game/narrative";

const LEAVE: Option = { id: "leave" };

const exchange = (id: string, chosen: Exchange, partner?: Exchange): Option =>
  ({ id, exchange: { chosen, partner } });

const oneStat = (health: number, requires?: Exchange["requires"]): Option[] => [
  exchange("first", { health, resolve: 12, requires }),
  exchange("second", { health, testimony: 12, requires }),
  exchange("third", { health, affliction: 12, requires }),
  LEAVE,
];

/** Each scene supplies the words for its house's offers, in display order. */
export const HOUSE_OFFERS: Option[][] = [
  oneStat(12), // I Self
  [ // II Livelihood
    exchange("first", { health: 12, resolve: 12 }),
    { ...exchange("second", { health: 12, resolve: 24 }), cost: 36 },
    LEAVE,
  ],
  [ // III Communication
    exchange("first", { health: 12 }, { health: 0, testimony: 12, requires: "student" }),
    exchange("second", { health: 12 }, { health: 0, affliction: 12, requires: "student" }),
    LEAVE,
  ],
  [ // IV Home
    exchange("first", { health: 24, resolve: 24 }),
    exchange("second", { health: 12, resolve: 12 }, { health: 12, resolve: 12 }),
    LEAVE,
  ],
  [ // V Creativity
    exchange("first", { health: 24, resolve: 12, testimony: 12 }),
    exchange("second", { health: 24, resolve: 12, affliction: 12 }),
    exchange("third", { health: 24, testimony: 12, affliction: 12 }),
    LEAVE,
  ],
  [ // VI Labor
    exchange("first", { health: 12, affliction: 12 }),
    exchange("second", { health: 24, affliction: 12, resolve: 12 }),
    exchange("third", { health: 36, affliction: 24, resolve: 12 }),
    LEAVE,
  ],
  [ // VII Relationships
    exchange("first", { health: 24, testimony: 12 }, { health: 0, affliction: 12 }),
    exchange("second", { health: 12, testimony: 12 }, { health: 12, affliction: 12 }),
    LEAVE,
  ],
  [ // VIII Transformation
    exchange("first", { health: 12, resolve: 24, affliction: -12 }),
    exchange("second", { health: 12, resolve: 24 }, { health: 0, affliction: -12, dark: true }),
    LEAVE,
  ],
  [ // IX Pilgrimage
    exchange("first", { health: 12, lowest: 12 }),
    exchange("second", { health: 24, lowest: 24 }),
    LEAVE,
  ],
  oneStat(12, "leader"), // X Achievement
  oneStat(0, "leastHealth"), // XI Friendship
  [ // XII The Hidden
    exchange("first", { health: "all", resolve: 24 }),
    { ...exchange("second", { health: 0, resolve: 24, dark: true }), cost: 36 },
    LEAVE,
  ],
];
