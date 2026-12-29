# Space Prince — Houses

Narrative encounters happen in the twelve houses of the Prince’s [natal chart](chart.md).
The [map](map.md#4-seeding) draws the house on arrival.
The [encounter rules](encounters.md) cover the draw within the house, the player’s choice and its consequences.

## 1. What a house fixes

Each [house](../../client/src/data/houses.ts) has a name and a fixed [place relative to the Ascendant](../writing/house-matrix.md#game-correspondences).
All twelve signs share the house’s [six ordinary offers](encounters.md#2-the-twelve-houses).
Seven houses also have a [Joy response](encounters.md#4-joy) associated with a particular planet.
The house’s group determines how its occupants affect the draw.

## 2. What the chart supplies

In whole-sign houses, the Ascendant’s sign occupies I and each following sign occupies the next house.
Each Prince keeps the same house signs and rulers across runs.

- **Sign** determines the [scene](../writing/scenes.md#the-sign), including its people, place, season and manner.
- **Ruler** means the planet that [rules the sign](../writing/planet-matrix.md#sign-matrix).
  The client derives it with [`houseRuler`](../../client/src/game/chart.ts), even when the house is empty or the ruler is unrevealed or dark.
  It supplies the colour of the visited node, house coin, chart highlight and ambient tint.
  It also determines the [chorus](../presentation/screens.md#42-nodes) and [music](../presentation/music.md).
- **Occupants** are the revealed planets whose natal sign matches the house’s sign.
  Their combined [dignity](encounters.md#5-planets-in-the-house) weights the ordinary responses.

With Aquarius rising, Cancer falls on VI (Labor).
The Moon rules the scene and Mars can grant Joy.
Once revealed, Jupiter in Cancer adds 24 to the dignity sum through exaltation.

## 3. What the run supplies

The [revealed planets](mechanics.md#111-planet-reveal-schedule), current Health and gains from this run determine which planets can take each offer.
The draw uses these [eligible selections](encounters.md#3-how-an-option-resolves).
Light determines whether the player can pay a drawn price.
The Joy planet’s Health matters even when another planet will receive the benefit.

## 4. The twelve houses

Each name links to the house’s meanings in the writing guide.

| House | Group | Joy | What the house offers |
| --- | --- | --- | --- |
| [I Self](../writing/house-matrix.md#i--self) | Angular | Mercury | Train one stat for free or spend Health for twice the gain |
| [II Livelihood](../writing/house-matrix.md#ii--livelihood) | Averse | — | Trade Health for Stamina or earned Stamina for Health |
| [III Communication](../writing/house-matrix.md#iii--communication) | Favorable | Moon | Restore Health or learn from another planet |
| [IV Home](../writing/house-matrix.md#iv--home) | Angular | — | Give one or two planets Health or Stamina |
| [V Creativity](../writing/house-matrix.md#v--creativity) | Favorable | Venus | Combine two benefits on one planet |
| [VI Labor](../writing/house-matrix.md#vi--labor) | Averse | Mars | Bear a cost or help a planet recover |
| [VII Relationships](../writing/house-matrix.md#vii--relationships) | Angular | — | Train or restore planets and share the cost |
| [VIII Transformation](../writing/house-matrix.md#viii--transformation) | Averse | — | Trade one planet’s Damage for Stamina on itself or another planet |
| [IX Pilgrimage](../writing/house-matrix.md#ix--pilgrimage) | Favorable | Sun | Restore Health or train a planet’s weakest stat |
| [X Achievement](../writing/house-matrix.md#x--achievement) | Angular | — | Train a leader alone or let it share the gain |
| [XI Friendship](../writing/house-matrix.md#xi--friendship) | Favorable | Jupiter | Share a restore between friends or train a planet for free |
| [XII The Hidden](../writing/house-matrix.md#xii--the-hidden) | Averse | Saturn | Give up all remaining Health or spend Light to restore Health |

See the [house and planet matrix](../writing/house-planet-matrix.md) for each planet’s concerns in each house, the [planet and sign matrix](../writing/planet-matrix.md) for placements and [astrology.md](../research/astrology/astrology.md#favorable-and-unfavorable-houses) for the historical distinctions.
