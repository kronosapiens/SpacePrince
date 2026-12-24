# Twelve equally likely houses

> The December 14, 2026 menus distributed healing among houses that now [offer training](../../../mechanics/encounters.md#2-the-twelve-houses).

Seven houses selling healing give a player a 58.3% chance of finding it on a randomly rolled house.
The [weighted version](node-odds.md) gave four houses triple weight to reach 60%.
This study moves the choice of what each house offers into its menu and keeps the map rolls independent.

## How much does availability explain?

With a house chance of 11 in 30, the first comparison changed only the distribution and the number of houses offering the expanded menu.
All four original sellers charged 120 for 36 Health on one planet or 240 for 48 each, discounted to 192 with joy.
II, IV and VII offered the same purchases without a joy discount in the seven-house comparison.

| House rolls | Switch improves both | Ruler wins | Bought healing by map 2 | Distinct houses visited |
| --- | ---: | ---: | ---: | ---: |
| Weighted, four sell healing | 77.5% | 17.3% | 69.8% | 6.5 |
| Equal, four sell healing | 71.8% | 9.9% | 53.8% | 6.8 |
| Equal, seven sell healing | 76.4% | 16.4% | 69.4% | 7.0 |

Giving the same menu to seven houses recovered most of the difference.
The next question is whether these stops can present different decisions.

## What happened with individual menus?

**The hand-tuned version below preserved the balance of the weighted version and exposed more of the twelve houses.**
The full-chart comparison covers 480 charts and 2,400 starts per strategy per version.
Success means beating the first aggressive run on both maps cleared and Light remaining in one of the next two attempts.

| Measure | Weighted houses | Individual menus |
| --- | ---: | ---: |
| Improve after switching | 76.6% | 76.5% |
| Improve while continuing to attack | 38.7% | 37.6% |
| Ruler wins | 18.7% | 18.4% |
| Attack wins | 2.6% | 3.2% |
| Ruler wins without buying healing | 1.2% | 1.4% |
| Median Light ratio | 3.90× | 3.68× |
| Ruler purchases leaving the whole chart at full Health | 13.8% | 13.9% |
| Distinct houses visited per ruler run | 6.46 | 7.39 |

The difference in successful switches was −0.1 percentage points (paired 95% interval −1.8 to +1.5).
Both versions missed the [80% target](README.md#targets-for-a-fully-unlocked-chart).
The new menus also changed the overall house chance from 11 in 30 to 23 in 60, so the table compares complete configurations.
Among the 1,575 matched ruler runs reaching eight house visits in both versions, the first eight visits covered 5.59 distinct houses with weights and 6.03 with equal odds.

On 480 new Princes with normal unlocks, 77.1% improved after switching with individual menus, compared with 73.3% with weights.
Continuing to attack also improved more often, at 35.8% versus 31.3%.
These simulations supply the strategy change and cannot establish whether a human player will discover it.

## A menu to playtest

Roll a house on 23 of 60 nodes on average, then pick uniformly from I through XII.
The fixed opening map retains its existing encounters.
Prices are in Light before occupant adjustments, and healing stops at each planet's maximum.
Each offer uses [existing effects](https://github.com/kronosapiens/SpacePrince/blob/1df707e962d29801db949f62a50a7526dd003aca/client/src/data/houses.ts).

| House | Ordinary choices | With the joy planet at full Health |
| --- | --- | --- |
| I Self | Give up 36 max Health to revive one planet or restore it in full | Mercury extends the exchange to the chart |
| II Livelihood | Gain 12 Healing for 36 tension, pay 72 to avoid it, or buy 36 Health each for 192 | |
| III Communication | Buy 24 on one for 72 or 36 each for 192 | Moon brings the group price to 144 |
| IV Home | Buy 72 on one for 144 or 48 each for 240 | |
| V Creativity | Buy 36 on one for 96 or 36 each for 216 | Venus raises group healing to 48 each |
| VI Labor | Gain 12 Damage for 36 tension or pay 72 to avoid it | Mars extends the trade to every lit planet |
| VII Relationships | Give up 36 Damage to revive one planet or buy 48 each for 240 | |
| VIII Transformation | Gain 6 Fortune for 36 tension or pay 72 to avoid it | |
| IX Pilgrimage | Buy 72 on one for 180 or 60 each for 300 | Sun brings the group price to 240 |
| X Achievement | Give up 18 Fortune to revive one planet or restore it in full | |
| XI Friendship | Buy 48 each for 216 | Jupiter brings the price to 168 |
| XII The Hidden | Gain 12 max Health for 36 tension or pay 72 to avoid it | Saturn extends the trade to every lit planet |

III, IV, V, VII, IX and XI also allow leaving for free.
The usual fallback applies when no option is legal.
Reviving for a stat returns a planet at half Health.
Buying healing works from zero.

At Home, ruler play made 348 single purchases and 1,119 group purchases.
At Relationships, it gave up Damage 224 times and bought group healing 1,154 times.
Those are good places to check whether a player can explain when each choice is worthwhile.
The simulator never chose the group stat trade at VI or XII in these runs.
Its house policy favors immediate survival, which limits what it can tell us about long-term stat investments.

The client already [looks up offers by house number](https://github.com/kronosapiens/SpacePrince/blob/1df707e962d29801db949f62a50a7526dd003aca/client/src/game/narrative.ts).
A playtest would also need scene lines for new options and [occupant information](https://github.com/kronosapiens/SpacePrince/blob/1df707e962d29801db949f62a50a7526dd003aca/client/src/screens/EncounterNarrative.tsx) at IV and VII so players can see why the prices change.
The study changed only the simulation.

## Reproducing the comparisons

Use the [existing methods](methods.md#matches-and-measurements) and ordinary Heal scoring.
On seed 950017, the weighted control reproduced all 3,600 prior results for maps and Light across attack, ruler and ruler without paid healing.
The menu search tested seven sets of menus at three node probabilities on the first 64 charts of 459720.
The subsequent comparisons used seeds 950021 and 950023, each with 240 fresh charts and five game seeds per chart.
The hand-tuned version used 23 chances in 60 and a revival at VII.
The separate new Prince comparison used seed 950022.

The no-purchase comparison excludes paid healing wherever it appears, keeping stat trades and other spending available in route forecasts and actual play.
