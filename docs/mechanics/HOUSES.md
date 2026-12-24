# Space Prince — Houses

The twelve houses of the Prince's own chart are where narrative encounters happen.
This reference describes what each house fixes, what the chart and the run supply, and each house's exchange.
The rules of an encounter are in [ENCOUNTERS.md](ENCOUNTERS.md), and how its scene is written in [SCENES.md](../writing/SCENES.md).
Chart construction (whole-sign houses, the Ascendant) is in [CHART.md](CHART.md), and map topology in [MAP.md](MAP.md).
The [house matrix](../writing/HOUSE_MATRIX.md) holds each house's sourced meanings, the [house and planet matrix](../writing/HOUSE_PLANET_MATRIX.md) each planet's wants in each house, and the [planet and sign matrix](../writing/PLANET_MATRIX.md) the planets in the signs.
The historical concepts and their qualifications are in [ASTROLOGY.md](../research/astrology/ASTROLOGY.md#favorable-and-unfavorable-houses).

## 1. What a house fixes

Each house has a number, a name, a place, a game ruler and a set of choices shared by all charts.
The client reads them from [houses.ts](../../client/src/data/houses.ts) and [house-offers.ts](../../client/src/data/house-offers.ts).

- **Number and name.** I Self through XII The Hidden, each with a one-line gloss.
- **Place.** Each house has a [fixed relationship to the Ascendant](../writing/HOUSE_MATRIX.md#game-correspondences).
  VII faces I across the chart.
- **Exchange.** The house sets which stats can change and who pays ([ENCOUNTERS.md §1](ENCOUNTERS.md#1-choosing-an-exchange)).
- **Joy.** Seven houses have a joy planet, from the traditional joys: Mercury in I, the Moon in III, Venus in V, Mars in VI, the Sun in IX, Jupiter in XI, and Saturn in XII.
  If that planet is unlocked and at full Health on arrival, the planet trained gains 12 Fortune ([ENCOUNTERS.md §4](ENCOUNTERS.md#4-joy)).
- **Game ruler.** The traditional ruler of the sign whose number matches the house's: Aries for I, Taurus for II, and so on.
  It supplies presentation only: the node's color on the map, and the narrative screen's coin, tint, and music.
  It is distinct from the joy, the planets in the house, and the ruler of the sign the chart puts there, even when they name the same planet.

## 2. What the chart supplies

Under whole-sign houses the Ascendant's sign falls on I and each later sign on the next house, so a Prince always meets the same sign in a house.

- **The sign on the house** selects the [scene](../writing/SCENES.md#the-sign) and shapes its people, place, season, and manner.
  The sign changes only the words; all twelve signs of a house share its options and amounts.
- **The planets in the house** are the unlocked planets whose natal sign is the house's sign.
  Each occupant’s dignity affects only its own fixed Health cost ([ENCOUNTERS.md §5](ENCOUNTERS.md#5-planets-in-the-house)).
  Scenes are written to work with any planet in the house, or none.
  Dignity is not an input to relational encounters ([MECHANICS.md §10](MECHANICS.md#10-health-and-recovery)).

## 3. What the run supplies

The run's state decides which options can be taken, and by which planets.

- **Health** determines which planets can take each exchange.
  A planet at zero can take part in specific exchanges in VII, VIII and XII.
- **Light** can buy extra capacity in II and XII.
- **Gains** affect the effective stats used to compare planets and determine what further training they can accept.
- **Fortune** on arrival can lower that planet’s Health payment.

Only unlocked planets take part ([MECHANICS.md §11.1](MECHANICS.md#111-planet-unlock-schedule)).

## 4. The twelve houses

| House | Joy | Game ruler | The exchange |
| --- | --- | --- | --- |
| [I Self](../writing/HOUSE_MATRIX.md#i--self) | Mercury | Mars | Choose a stat to train |
| [II Livelihood](../writing/HOUSE_MATRIX.md#ii--livelihood) | — | Venus | Spend Light for twice the gain in max Health |
| [III Communication](../writing/HOUSE_MATRIX.md#iii--communication) | Moon | Mercury | Teach a weaker planet Healing or Damage |
| [IV Home](../writing/HOUSE_MATRIX.md#iv--home) | — | Moon | Add max Health to one planet or split it between two |
| [V Creativity](../writing/HOUSE_MATRIX.md#v--creativity) | Venus | Sun | Train two stats together |
| [VI Labor](../writing/HOUSE_MATRIX.md#vi--labor) | Mars | Mercury | Choose how much Health to spend on a growing set of gains |
| [VII Relationships](../writing/HOUSE_MATRIX.md#vii--relationships) | — | Venus | Train two planets and choose who pays Health |
| [VIII Transformation](../writing/HOUSE_MATRIX.md#viii--transformation) | — | Mars | Give up Damage from the recipient or a dark planet for max Health |
| [IX Pilgrimage](../writing/HOUSE_MATRIX.md#ix--pilgrimage) | Sun | Jupiter | Train the lowest stat |
| [X Achievement](../writing/HOUSE_MATRIX.md#x--achievement) | — | Saturn | Train a planet in a stat where it leads |
| [XI Friendship](../writing/HOUSE_MATRIX.md#xi--friendship) | Jupiter | Saturn | Give a free gain to a lit planet with the least Health |
| [XII The Hidden](../writing/HOUSE_MATRIX.md#xii--the-hidden) | Saturn | Jupiter | Go dark or spend Light on a dark planet to gain max Health |

Each house links to its entry in the house matrix.
The options and their amounts are in [ENCOUNTERS.md §2](ENCOUNTERS.md#2-the-twelve-houses).
