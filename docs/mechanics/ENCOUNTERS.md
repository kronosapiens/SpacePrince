# Space Prince — House Encounters

A narrative encounter is one decision in one of the twelve houses of the Prince's own chart.
The house fixes the options and their amounts; the scene, written for the house and the sign on it, supplies only the words.
The houses are described in [HOUSES.md](HOUSES.md), how scenes are written in [SCENES.md](../writing/SCENES.md), and the screen in [SCREENS.md §3.2](../presentation/SCREENS.md#32-narrative-layout-asymmetric).
In the client, the twelve rows are `HOUSE_OPTIONS` in [houses.ts](../../client/src/data/houses.ts), the resolver is [narrative.ts](../../client/src/game/narrative.ts), and the words beside each option are in [copy/narrative.ts](../../client/src/copy/narrative.ts).

## 1. Places and exchanges

A house's place decides its exchange.

- **The angles** (I, IV, VII, X) bring a planet back for one of its stats.
- **The favorable places** (III, V, IX, XI) restore a planet for Light.
- **The averse places** (II, VI, VIII, XII) grow a stat for tension.

Each angle and each averse place has one stat, so each stat is grown at one averse house and given up at the next angle in house order: Ease at II and IV, Press at VI and VII, Fortune at VIII and X, Composure at XII and I.
No option in a house generates Light.
Light is expended to restore a planet in a favorable place, or to be spared the tension in an averse place; it never buys a stat.
The sign changes only the words: all twelve signs of a house share its options and amounts.

## 2. The twelve houses

| House | Place | Option 1 | Option 2 | Joy option |
|---|---|---|---|---|
| I Self | angle | A combusted planet returns and gives up 12 Composure | A lit planet is restored in full and gives up 12 Composure | Mercury: every planet that needs it, 12 Composure each |
| II Livelihood | averse | A planet takes 24 tension and gains 12 Ease | Expend 48 Light and take nothing | |
| III Communication | favorable | Expend 48 Light to restore 24 on a planet | Leave | Moon: expend 96 Light to restore 24 on every lit planet |
| IV Home | angle | A combusted planet returns and gives up 12 Ease | A lit planet is restored in full and gives up 12 Ease | |
| V Creativity | favorable | Expend 48 Light to restore 24 on a planet | Leave | Venus: expend 96 Light to restore 24 on every lit planet |
| VI Labor | averse | A planet takes 24 tension and gains 12 Press | Expend 48 Light and take nothing | Mars: every lit planet takes 24 tension and gains 12 Press |
| VII Relationships | angle | A combusted planet returns and gives up 12 Press | A lit planet is restored in full and gives up 12 Press | |
| VIII Transformation | averse | A planet takes 24 tension and gains 6 Fortune | Expend 48 Light and take nothing | |
| IX Pilgrimage | favorable | Expend 48 Light to restore 24 on a planet | Leave | Sun: expend 96 Light to restore 24 on every lit planet |
| X Achievement | angle | A combusted planet returns and gives up 6 Fortune | A lit planet is restored in full and gives up 6 Fortune | |
| XI Friendship | favorable | Expend 48 Light to restore 24 on a planet | Leave | Jupiter: expend 96 Light to restore 24 on every lit planet |
| XII The Hidden | averse | A planet takes 24 tension and gains 12 Composure | Expend 48 Light and take nothing | Saturn: every lit planet takes 24 tension and gains 12 Composure |

Amounts are as the screen shows them: one step of a stat is 12, which Fortune shows as 6.
On screen a joy option comes before the leave or the option that expends Light, and after the other two in House I.
The amounts are placeholders, to be retuned after playing.

## 3. How an option resolves

An option is taken whole or not at all: if its Light cannot be expended, or the chosen planet cannot take it, nothing in it applies.
A planet's effects apply in order, each against the Composure the earlier ones left.
Tension stops at the Composure stat, and a planet that reaches it combusts ([MECHANICS.md §10](MECHANICS.md#10-combustion)).

- **At an angle** the player chooses one planet, and it gives up one step of the house's stat before anything else.
  A stat given up stops at 12, which Fortune shows as 6: a planet whose stat is already there cannot be chosen.
  A combusted planet returns at half its Composure, as revival at a map's opening does ([MECHANICS.md §11.3](MECHANICS.md#113-necessity-at-relational-openings-and-revival-at-map-openings)).
  A lit planet has all its tension removed; one carrying no tension cannot be chosen.
  Because the stat is given up first, in House I the planet comes back against its lowered Composure stat.
- **In a favorable place** Light is expended to remove 24 tension from a chosen lit planet, no more than it carries; a planet with no tension cannot be chosen.
- **In an averse place** the chosen lit planet gains the stat, then takes the tension, and may combust from it; it keeps the gain.
  Because the stat is gained first, in House XII the tension lands against the raised Composure stat.
  The option that expends Light changes nothing else, and it cannot be taken with less Light than it asks.

The joy option is the every-planet form of the house's exchange.
It reaches each planet that can take it and leaves out the rest, and it cannot be taken when no planet can.
In House I every combusted planet returns and every lit planet carrying tension is restored in full, each giving up 12 Composure; a planet already at 12 is left out.
In a favorable place the Light is expended once, and every lit planet carrying tension has 24 removed.
In VI and XII every lit planet gains the stat and takes the tension.

A stat gained or given up lasts the rest of the run (`gains` in [STATE.md](STATE.md)).
The stop at 12 (Fortune at 6) applies to the stat the planet panel shows: the planet's base, its sign's additions, and the run's changes together.

## 4. The joy option

Seven houses have a joy planet ([HOUSES.md §1](HOUSES.md#1-what-a-house-fixes)).
Its option is shown once that planet is unlocked, wherever it sits in the chart.
It can be taken only while the planet is at full Composure: lit and carrying no tension.
Otherwise it stays on screen, disabled.
A house whose joy planet is not yet unlocked offers its two options alone.
The House I joy option is drafted, open to change after playing.

## 5. Planets in the house

The planets in the house are the unlocked planets whose natal sign is the house's sign, lit or not.
Each counts +1 in domicile or exaltation and −1 in detriment or fall, and only the sign of the total applies.
A favorable total makes the terms better and an unfavorable one worse: by 24 Light where the option expends Light, otherwise by 12 tension taken, never below zero.
A stat given up never moves, so at an angle the planets in the house change nothing, and the screen does not name them there.
Elsewhere, when they change the terms, the screen names each one in domicile, exaltation, detriment or fall, with its dignity, and says whether the terms are better or worse.
Scenes do not mention them.

## 6. Leaving

A favorable place offers a leave of its own.
That is drafted, open to change after playing: the favorable places are the kind ones, and nothing else there can be taken at zero Light.
An angle or an averse place has no leave of its own, so its choice is forced, and some of its options are bad.
In any house where no offered option can be taken, a leave is added so the game cannot lock; every house shares its line.
It takes the place of the joy option, which is left out.
Since a favorable place always has its own, this leave shows only at an angle where no planet can come back or be restored, or, in principle, in an averse place.
An option that cannot be taken stays on screen, disabled: not enough Light, no planet that can take it, or a joy planet that is not at full Composure.

## 7. One decision

Choosing a house on the map commits entry before the scene is shown.
The encounter is saved before the chorus, and a reload resumes the same scene.
Each scene asks one decision, with no stages.
Hovering or focusing an option previews its effects on the chart, computed by the resolver, without committing.
An option for a chosen planet enters targeting: hovering a planet previews its exact result, activating it resolves the choice, and a background click or Escape cancels.
Any other option resolves on one activation.
A resolved encounter cannot resolve again, and house encounters do not advance the planet-unlock count.
The run's stat changes are the only state a house leaves behind; lasting effects, wagers, and scenes of more than one stage are deferred.

## 8. Scene identity and selection

There is one scene for each house–sign pair, 144 in all, in the [house modules](../../client/src/data/narrative).
A scene holds a setting and one line for each option in its house's row, keyed by the option's id; it carries no effects or amounts.
Its id, the `scenarioId` saved with the encounter, is derived from the house and the sign, as in `house-07-capricorn`.
The house and the sign on it select the scene, so a Prince meets the same scene on every visit to a house.
Selection keeps a no-repeat history for when a pair has more than one scene: it prefers one not yet seen this run, repeats once all are seen, and never uses a scene written for another sign.
The prototype selects with a fresh entry seed; production will select through a VRF request after entry commitment.
