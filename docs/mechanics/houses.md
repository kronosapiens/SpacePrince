# Space Prince — Houses

The twelve houses of the Prince's own chart are where narrative encounters happen.
This reference describes what each house fixes, what the chart and the run supply, and each house's exchange.
The rules of an encounter are in [encounters.md](encounters.md), and how its scene is written in [scenes.md](../writing/scenes.md).
Chart construction (whole-sign houses, the Ascendant) is in [chart.md](chart.md), and map topology in [map.md](map.md).
The [house matrix](../writing/house-matrix.md) holds each house's sourced meanings, the [house and planet matrix](../writing/house-planet-matrix.md) each planet's wants in each house, and the [planet and sign matrix](../writing/planet-matrix.md) the planets in the signs.
The historical concepts and their qualifications are in [astrology.md](../research/astrology/astrology.md#favorable-and-unfavorable-houses).

## 1. What a house fixes

Each house has a number, a name, a place and a set of choices shared by all charts.
The client reads them from [houses.ts](../../client/src/data/houses.ts) and [house-offers.ts](../../client/src/data/house-offers.ts).

- **Number and name.** I Self through XII The Hidden, each with a one-line gloss.
- **Place.** Each house has a [fixed relationship to the Ascendant](../writing/house-matrix.md#game-correspondences).
  VII faces I across the chart.
- **Exchange.** The house sets which stats can change and who pays ([encounters.md §1](encounters.md#1-choosing-an-exchange)).
- **Joy.** Seven houses have a joy planet, from the traditional joys: Mercury in I, the Moon in III, Venus in V, Mars in VI, the Sun in IX, Jupiter in XI, and Saturn in XII.
  If that planet is unlocked and at full Health on arrival, the planet trained gains 12 Fortune ([encounters.md §4](encounters.md#4-joy)).

## 2. What the chart supplies

In the whole-sign system, the Ascendant’s sign occupies I and each following sign occupies the next house.
Each Prince keeps the same house signs and rulers across runs.

- **The sign on the house** selects the [scene](../writing/scenes.md#the-sign) and shapes its people, place, season, and manner.
  All twelve signs of a house share its options and amounts.
- **The house ruler** is the planet that [rules that sign](../writing/planet-matrix.md#sign-matrix).
  The client derives it from the Prince’s chart with [`houseRuler`](../../client/src/game/chart.ts), even when the house is empty or the ruler is locked or dark.
  The ruler supplies the color of the visited node, the house coin, the chart highlight and the ambient tint.
  It also determines the [chorus](../presentation/screens.md#42-nodes) and [music](../presentation/music.md).
  Rulership alone has no effect on the offers or their cost.
- **The planets in the house** are the unlocked planets whose natal sign is the house's sign.
  Each occupant’s dignity affects only its own fixed Health cost ([encounters.md §5](encounters.md#5-planets-in-the-house)).
  Scenes are written to work with any planet in the house, or none.
  Dignity is not an input to relational encounters ([mechanics.md §10](mechanics.md#10-health-and-recovery)).

With Aquarius rising, Cancer falls on VI (Labor), so the Moon rules the encounter.
Mars still rejoices in VI.
If Jupiter occupies VI, its exaltation in Cancer lowers its own Health cost.

## 3. What the run supplies

The run's state decides which options can be taken, and by which planets.

- **Health** determines which planets can take each exchange.
  A planet at zero can take part in specific exchanges in VII, VIII and XII.
- **Light** can buy extra capacity in II and XII.
- **Gains** affect the effective stats used to compare planets and determine what further training they can accept.
- **Fortune** on arrival can lower that planet’s Health payment.

Only unlocked planets take part ([mechanics.md §11.1](mechanics.md#111-planet-unlock-schedule)).

## 4. The twelve houses

| House | Joy | The exchange |
| --- | --- | --- |
| [I Self](../writing/house-matrix.md#i--self) | Mercury | Choose a stat to train |
| [II Livelihood](../writing/house-matrix.md#ii--livelihood) | — | Spend Light for twice the gain in max Health |
| [III Communication](../writing/house-matrix.md#iii--communication) | Moon | Teach a weaker planet Healing or Damage |
| [IV Home](../writing/house-matrix.md#iv--home) | — | Add max Health to one planet or split it between two |
| [V Creativity](../writing/house-matrix.md#v--creativity) | Venus | Train two stats together |
| [VI Labor](../writing/house-matrix.md#vi--labor) | Mars | Choose how much Health to spend on a growing set of gains |
| [VII Relationships](../writing/house-matrix.md#vii--relationships) | — | Train two planets and choose who pays Health |
| [VIII Transformation](../writing/house-matrix.md#viii--transformation) | — | Give up Damage from the recipient or a dark planet for max Health |
| [IX Pilgrimage](../writing/house-matrix.md#ix--pilgrimage) | Sun | Train the lowest stat |
| [X Achievement](../writing/house-matrix.md#x--achievement) | — | Train a planet in a stat where it leads |
| [XI Friendship](../writing/house-matrix.md#xi--friendship) | Jupiter | Give a free gain to a lit planet with the least Health |
| [XII The Hidden](../writing/house-matrix.md#xii--the-hidden) | Saturn | Go dark or spend Light on a dark planet to gain max Health |

Each house links to its entry in the house matrix.
The options and their amounts are in [encounters.md §2](encounters.md#2-the-twelve-houses).
