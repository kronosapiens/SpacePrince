# Space Prince — House Encounters

This page describes the exchanges in live runs.
For new scenes, use the [house writing guide](../writing/SCENES.md) and the [offers in the gallery](../../client/src/data/house-offers.ts).

A narrative encounter is one decision in one of the twelve houses of the Prince's own chart.
The house fixes the options and their amounts; the scene, written for the house and the sign on it, supplies only the words.
The houses are described in [HOUSES.md](HOUSES.md), how scenes are written in [SCENES.md](../writing/SCENES.md), and the screen in [SCREENS.md §3.2](../presentation/SCREENS.md#32-narrative-layout-asymmetric).
The client reads the twelve rows from `HOUSE_OPTIONS` in [houses.ts](../../client/src/data/houses.ts) and resolves them in [narrative.ts](../../client/src/game/narrative.ts).
The words beside each option are in [copy/exchange.ts](../../client/src/copy/exchange.ts) for VII and [copy/narrative.ts](../../client/src/copy/narrative.ts) for the other houses.

## 1. Places and exchanges

- **I, IV and X** restore Health in exchange for a stat.
- **III, V, IX and XI** restore Health in exchange for Light, even from zero Health.
- **II, VI, VIII and XII** grow a stat in exchange for Health, or let the player spend Light to avoid the exchange.
- **VII** trains two planets together and lets the player decide how to divide the Health cost.

No house option generates Light.

The sign changes only the words: all twelve signs of a house share its options and amounts.

## 2. The twelve houses

| House | Option 1 | Option 2 | Joy option |
|---|---|---|---|
| I Self | A planet at zero returns at half Health and gives up 12 max Health | A lit planet is restored in full and gives up 12 max Health | Mercury: every planet that needs it, 12 max Health each |
| II Livelihood | A planet takes 24 tension and gains 12 Healing | Expend 48 Light and take nothing | |
| III Communication | Expend 48 Light to restore up to 24 Health on a planet | Leave | Moon: expend 96 Light to restore up to 24 Health on each injured planet |
| IV Home | A planet at zero returns at half Health and gives up 12 Healing | A lit planet is restored in full and gives up 12 Healing | |
| V Creativity | Expend 48 Light to restore up to 24 Health on a planet | Leave | Venus: expend 96 Light to restore up to 24 Health on each injured planet |
| VI Labor | A planet takes 24 tension and gains 12 Damage | Expend 48 Light and take nothing | Mars: every lit planet takes 24 tension and gains 12 Damage |
| VII Relationships | First planet pays 24 Health for +12 Healing on itself and +12 Damage on the second | Same gains, both planets pay 12 Health | |
| VIII Transformation | A planet takes 24 tension and gains 12 Fortune | Expend 48 Light and take nothing | |
| IX Pilgrimage | Expend 48 Light to restore up to 24 Health on a planet | Leave | Sun: expend 96 Light to restore up to 24 Health on each injured planet |
| X Achievement | A planet at zero returns at half Health and gives up 12 Fortune | A lit planet is restored in full and gives up 12 Fortune | |
| XI Friendship | Expend 48 Light to restore up to 24 Health on a planet | Leave | Jupiter: expend 96 Light to restore up to 24 Health on each injured planet |
| XII The Hidden | A planet takes 24 tension and gains 12 max Health | Expend 48 Light and take nothing | Saturn: every lit planet takes 24 tension and gains 12 max Health |

One step of any stat is 12.
On screen a joy option comes before the leave or the option that expends Light, and after the other two in House I.
The amounts are placeholders, to be retuned after playing.

## 3. How an option resolves

On entry, each lit, unlocked player planet rolls [Fortune](MECHANICS.md#113-fortune) once.
A fortunate planet pays 12 less on a positive fixed Health cost, after any adjustment for occupants (§5).
A cost of 12 becomes zero.
Apply the discount to each payer separately, including when one pays for another.
Light costs, stat sacrifices, healing and offers that take all remaining Health stay unchanged.

An option is taken whole or not at all: if its Light cannot be expended, or the chosen planet cannot take it, nothing in it applies.
A planet's effects apply in order, each against the Health the earlier ones left.
Tension stops at max Health, where the planet goes dark ([MECHANICS.md §10](MECHANICS.md#10-health-and-recovery)).

- **In I, IV and X** the player chooses one planet, and it gives up one step of the house's stat before anything else.
  A planet whose stat is already at the minimum of 12 cannot be chosen.
  A planet at zero returns at half Health.
  A lit planet has all its tension removed; one carrying no tension cannot be chosen.
  Because the stat is given up first, in House I the planet comes back against its lowered max Health.
- **In III, V, IX and XI** spending Light restores up to 24 Health to a chosen unlocked planet, even from zero.
  A planet already at full Health cannot be chosen.
- **In II, VI, VIII and XII** the chosen lit planet gains the stat, then takes the tension, and may combust from it; it keeps the gain.
  Because the stat is gained first, in House XII the tension lands against the raised max Health.
  The option that expends Light changes nothing else, and it cannot be taken with less Light than it asks.
- **In VII** the player chooses two different unlocked planets in order.
  The first gains 12 Healing and the second gains 12 Damage.
  Neither gain can bring the run bonus for that stat on that planet above 24.
  A paying planet must stay lit, even if its cost falls to zero.
  When the first pays for both, a dark planet can receive the Damage gain and stays dark.

The joy option is the every-planet form of the house's exchange.
It reaches each planet that can take it and leaves out the rest, and it cannot be taken when no planet can.
In House I every planet at zero returns at half Health and every lit planet carrying tension is restored in full, each giving up 12 max Health; a planet already at 12 is left out.
In III, V, IX and XI the player pays once to restore up to 24 Health on every injured unlocked planet, including those at zero.
In VI and XII every lit planet gains the stat and takes the tension.

A stat gained or given up lasts the rest of the run (`gains` in [STATE.md](STATE.md)).
The minimum of 12 applies to the total shown in the planet panel, including placement bonuses and changes during the run.

## 4. The joy option

Seven houses have a joy planet ([HOUSES.md §1](HOUSES.md#1-what-a-house-fixes)).
Its option is shown once that planet is unlocked, wherever it sits in the chart.
It can be taken only while the planet is at full Health: lit and carrying no tension.
Otherwise it stays on screen, disabled.
A house whose joy planet is not yet unlocked offers its two options alone.
The House I joy option is drafted, open to change after playing.

## 5. Planets in the house

The planets in the house are the unlocked planets whose natal sign is the house's sign, lit or not.
In VII each occupant changes only its own share of a positive Health cost.
Domicile reduces that cost by 12 and exaltation by 24.
Detriment adds 12 and fall adds 24.
Fortune applies after dignity, with a minimum cost of zero.

In the other houses each occupant counts +1 in domicile or exaltation and −1 in detriment or fall, and only the sign of the total applies.
A favorable total makes the terms better and an unfavorable one worse: by 24 Light where the option expends Light, otherwise by 12 tension taken, never below zero.
The stat cost in I, IV and X stays fixed, so the screen omits the planets in those houses.
Elsewhere, when they change the terms, the screen names each one in domicile, exaltation, detriment or fall, with its dignity, and says whether the terms are better or worse.
Scenes do not mention them.

## 6. Leaving

Houses III, V, VII, IX and XI always let the player leave for free.
The other houses require a choice whenever one is available.
If the player cannot take any option, a shared line for leaving replaces the joy option.
An option that cannot be taken stays on screen, disabled: not enough Light, no planet that can take it, or a joy planet that is not at full Health.

## 7. One decision

Choosing a house on the map commits entry before the scene is shown.
The encounter is saved before the chorus, and a reload resumes the same scene.
Each scene asks for one decision.
In VII the player chooses a response, then the two planets, or chooses Leave on its own.
Continue commits the choice and the game returns to the map after the chart shows the result.

In the other houses, hovering or focusing an option previews its effects on the chart, computed by the resolver, without committing.
An option for a chosen planet enters targeting: hovering a planet previews its exact result, activating it resolves the choice, and a background click or Escape cancels.
Any other option resolves on one activation.
A resolved encounter cannot resolve again, and house encounters do not advance the planet-unlock count.
The player carries changes to Health, Light and stats into the next encounter.

## 8. Scene identity and selection

There is one scene for each house–sign pair, 144 in all, in the [house modules](../../client/src/data/narrative).
A scene holds a setting and the responses keyed by option id.
In VII the screen supplies the shared Leave line.
Its id, the `scenarioId` saved with the encounter, is derived from the house and the sign, as in `house-07-capricorn`.
The house and the sign on it select the scene, so a Prince meets the same scene on every visit to a house.
Selection keeps a no-repeat history for when a pair has more than one scene: it prefers one not yet seen this run, repeats once all are seen, and never uses a scene written for another sign.
The prototype selects with a fresh entry seed; production will select through a VRF request after entry commitment.
