# Space Prince — Houses

The twelve houses of the Prince's own chart are where narrative encounters happen.
This reference describes what each house fixes, what the chart and the run supply, and each house's exchange.
The rules of an encounter are in [ENCOUNTERS.md](ENCOUNTERS.md), and how its scene is written in [SCENES.md](../writing/SCENES.md).
Chart construction (whole-sign houses, the Ascendant) is in [CHART.md](CHART.md), and map topology in [MAP.md](MAP.md).
The [house matrix](../writing/HOUSE_MATRIX.md) holds each house's sourced meanings, the [house and planet matrix](../writing/HOUSE_PLANET_MATRIX.md) each planet's wants in each house, and the [planet and sign matrix](../writing/PLANET_MATRIX.md) the planets in the signs.
The historical concepts and their qualifications are in [ASTROLOGY.md](../research/ASTROLOGY.md#favorable-and-unfavorable-houses).

## 1. What a house fixes

Each house has a number, a name, a place and a game ruler, seven have a joy, and each angle and averse place has a stat; none of these vary between charts.
The client reads them from [houses.ts](../../client/src/data/houses.ts).

- **Number and name.** I Self through XII The Hidden, each with a one-line gloss.
- **Place.** The angles are I, IV, VII and X.
  III, V, IX and XI aspect the Ascendant and are the favorable places; II, VI, VIII and XII are averse to it.
  The place decides the house's exchange ([ENCOUNTERS.md §1](ENCOUNTERS.md#1-places-and-exchanges)).
- **Stat.** Each angle and each averse place has one of the four stats, which an angle gives up and an averse place grows.
- **Joy.** Seven houses have a joy planet, from the traditional joys: Mercury in I, the Moon in III, Venus in V, Mars in VI, the Sun in IX, Jupiter in XI, and Saturn in XII.
  Once that planet is unlocked, wherever it sits in the chart, the house adds an option that reaches every planet, taken only while the planet is at full Health ([ENCOUNTERS.md §4](ENCOUNTERS.md#4-the-joy-option)).
- **Game ruler.** The traditional ruler of the sign whose number matches the house's: Aries for I, Taurus for II, and so on.
  It supplies presentation only: the node's color on the map, and the narrative screen's coin, tint, and music.
  It is distinct from the joy, the planets in the house, and the ruler of the sign the chart puts there, even when they name the same planet.

## 2. What the chart supplies

Under whole-sign houses the Ascendant's sign falls on I and each later sign on the next house, so a Prince always meets the same sign in a house.

- **The sign on the house** selects the scene: one is written for each house–sign pair, and the sign supplies its people, place, season, and manner ([SCENES.md](../writing/SCENES.md#the-sign-supplies-the-people-and-the-place)).
  The sign changes only the words; all twelve signs of a house share its options and amounts.
- **The planets in the house** are the unlocked planets whose natal sign is the house's sign.
  Their dignity in that sign makes the terms better or worse, and changes nothing at an angle ([ENCOUNTERS.md §5](ENCOUNTERS.md#5-planets-in-the-house)).
  Scenes are written to work with any planet in the house, or none.
  Dignity is not an input to relational encounters ([MECHANICS.md §10](MECHANICS.md#10-combustion)).

## 3. What the run supplies

The run's state decides which options can be taken, and by which planets.

- **Tension** decides who can be restored, and how near a planet is to combusting from tension taken.
- **Combustion**, derived from tension, decides who can come back at an angle.
- **Light** decides whether an option that expends it can be taken.
- **Gains**, the stat changes from earlier houses in the run, add to each stat; a stat given up stops at 12 (Fortune at 6), measured on the total.
- The joy planet's tension decides whether the joy option can be taken: only while it carries none.

Only unlocked planets take part ([MECHANICS.md §11.1](MECHANICS.md#111-planet-unlock-schedule)).

## 4. The twelve houses

| House | Place | Stat | Joy | Game ruler | The exchange |
|---|---|---|---|---|---|
| [I Self](../writing/HOUSE_MATRIX.md#i--self) | angle | Health | Mercury | Mars | Give up max Health to come back |
| [II Livelihood](../writing/HOUSE_MATRIX.md#ii--livelihood) | averse | Healing | — | Venus | Take tension, gain Healing |
| [III Communication](../writing/HOUSE_MATRIX.md#iii--communication) | favorable | — | Moon | Mercury | Expend Light to restore |
| [IV Home](../writing/HOUSE_MATRIX.md#iv--home) | angle | Healing | — | Moon | Give up Healing to come back |
| [V Creativity](../writing/HOUSE_MATRIX.md#v--creativity) | favorable | — | Venus | Sun | Expend Light to restore |
| [VI Labor](../writing/HOUSE_MATRIX.md#vi--labor) | averse | Damage | Mars | Mercury | Take tension, gain Damage |
| [VII Relationships](../writing/HOUSE_MATRIX.md#vii--relationships) | angle | Damage | — | Venus | Give up Damage to come back |
| [VIII Transformation](../writing/HOUSE_MATRIX.md#viii--transformation) | averse | Fortune | — | Mars | Take tension, gain Fortune |
| [IX Pilgrimage](../writing/HOUSE_MATRIX.md#ix--pilgrimage) | favorable | — | Sun | Jupiter | Expend Light to restore |
| [X Achievement](../writing/HOUSE_MATRIX.md#x--achievement) | angle | Fortune | — | Saturn | Give up Fortune to come back |
| [XI Friendship](../writing/HOUSE_MATRIX.md#xi--friendship) | favorable | — | Jupiter | Saturn | Expend Light to restore |
| [XII The Hidden](../writing/HOUSE_MATRIX.md#xii--the-hidden) | averse | Health | Saturn | Jupiter | Take tension, gain max Health |

Each house links to its entry in the house matrix.
The options and their amounts are in [ENCOUNTERS.md §2](ENCOUNTERS.md#2-the-twelve-houses), and the situation every scene in a house shares is in [SCENES.md](../writing/SCENES.md#the-house-fixes-the-situation).
