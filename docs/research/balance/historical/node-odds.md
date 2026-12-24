# How much placement does a map need?

> The December 14, 2026 simulations made access to healing depend on the map layout.
> [Every map now ends at the Crossing](../../../mechanics/MECHANICS.md#10-health-and-recovery).

**I would playtest independent rolls with 11 chances in 30 of a house, and a 60% chance that a house sells healing.**
This keeps every node independent of its neighbors and gives all twelve houses a role.
The strongest reason to test placement alongside it is that more players could see progress on their second run.

## What the player sees

Across 480 fully unlocked charts, switching means that after one aggressive run the player follows the ruler on both subsequent attempts.
Success means going farther and finishing with more Light in the same attempt.
The [targets](README.md#targets-for-a-fully-unlocked-chart) are at least 80% when switching and at most 40% when continuing to attack.

![Independent rolls reached 70.9–77.7% success after switching. Healing between relational encounters reached 80.9%, with 40.9% success for continued attacks.](2026-12-14/node-odds.png)

| Rolls and placement | Switch | Keep attacking | Ruler wins | Attack wins | Ruler wins without paid healing | Median Light ratio |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 45% houses, all equally likely | 70.9% | 35.9% | 20.1% | 5.0% | 4.1% | 3.31× |
| 40% houses, half offer healing | 73.9% | 37.3% | 18.0% | 3.3% | 2.3% | 3.56× |
| **36.7% houses, 60% offer healing** | **76.8%** | **38.1%** | **18.0%** | **2.7%** | **1.0%** | **3.89×** |
| 33.3% houses, 75% offer healing | 77.7% | 38.6% | 16.7% | 2.5% | 0.5% | 3.98× |
| Relational exit | 76.0% | 39.4% | 14.2% | 1.8% | 0.6% | 3.72× |
| Healing between relational encounters | 80.9% | 40.9% | 19.6% | 2.1% | 0.3% | 4.66× |

Every version uses ordinary Heal scoring, existing planetary stats, one Necessity roll and expanded menus at III, V, IX and XI.
Single healing costs 120 for up to 36 Health.
Group healing costs 240, reduced to 192 when the joy planet is at full Health, before occupant adjustments.
The 60% and 75% versions offer up to 48 per planet, the others 36.
The fixed first map for a new Prince keeps its original encounters.

With 480 new Princes and normal unlocks, the 60% version reached 79.2% when switching and 36.5% when continuing to attack.
Placing healing between relational encounters reached 84.6% and 41.0% respectively.
The simulator starts with an aggressive run, then carries unlocks forward separately for each strategy on the next two runs.

## What each additional rule buys

**Changing only the chance of a house controls difficulty.**
On the first 240 charts with 36 Health per planet, lowering the house chance from 50% to 45% cut ruler wins from 27.6% to 19.2% and attack wins from 7.4% to 4.4%.
Switching improved from 69.8% to 71.2%.

**Weighting the houses makes Light easier to use.**
At a fixed 40% house chance and 36 Health each, giving each healing house twice the weight of each other house raised switching from 69.9% to 74.0% on those charts.
The share of ruler runs buying healing by map 2 rose from 54% to 66%.

For the proposed playtest, give each healing house three times the weight of each other house.
On the two samples together, raising the share of healing houses from 60% to 75% while reducing overall house frequency added only 0.9 points to switching (95% interval −0.5 to +2.3).
Ruler runs visited 5.3 distinct houses instead of 6.5.
At 60%, 13.4% of ruler purchases left the entire chart at full Health, compared with 5.4% in the 40% house version with smaller purchases.
Watch whether the larger purchase reduces planning.

**Placement changes when players can spend.**
The following three versions all use the 36 Health menu and produce close to 60% relational encounters, 20% healing houses and 20% other houses over 20,000 maps.

| How nodes are assigned | No healing house on map | Can clear with at most one relational encounter | Ruler bought healing by map 2 | Switch improves both on run 2 |
| --- | ---: | ---: | ---: | ---: |
| Independent, 40% houses, half offer healing | 15.5% | 37.5% | 66.2% | 54.5% |
| Relational exit, 45% houses elsewhere, half offer healing | 15.4% | 27.2% | 67.4% | 56.4% |
| Relational encounters around healing, 45% houses elsewhere, all equally likely | 5.0% | 13.0% | 81.9% | 63.1% |

For the last row, make the first and last central nodes after the root relational.
When there are at least three central nodes after the root, make the middle one a random healing house, using the earlier middle for an even count.
Branches retain their independent rolls.

Compared with independent rolls at the same menu and similar encounter mix, this placement added 7.0 points to switching (95% interval +5.2 to +8.8).
It crossed both target lines in the pooled results, with switching at 80.9% (79.7–82.2%) and continued attacks at 40.9% (39.6–42.1%).
Against the proposed 60% version, the gain was 4.1 points, or 1.4 points after subtracting the increase in successful repeat attacks (interval −1.2 to +4.0).
The exit alone added almost exactly as much progress for repeat attacks as for switching.
I would skip that rule.

## Evidence and limits

The search tested 322 distinct configurations, including numeric variations of the expanded menu.
We used the first 48 charts from seed 50953 and the first 48 or 96 from 459720, with five game seeds per chart.
The first comparison used 240 fresh charts from seed 950017 and the replication used another 240 from 950018.
The table pools the six repeated configurations, giving 2,400 starts per strategy per configuration.
We paired runs by chart and game seed within each sample.
The 480 new Princes used seed 950019.
Replaying the first chart without forecast caching matched all 255 results checked across 17 settings.

Use the [same trial and resampling methods](methods.md#matches-and-measurements) as the earlier study.
We measured purchasing and house variety over all starts following the ruler.
Longer runs have more opportunities to visit distinct houses.
For house weights, list houses in ascending order, repeating each number by its weight, and index uniformly with the normal house draw.
Placement uses the [existing study rules](methods.md#map-placement).
The separate map comparison uses the first map from run index 0 on each of 20,000 fully unlocked charts with master seed 950020.
It counts possible routes independent of survival and player choices.
The simulations measure available feedback.
Human playtests are needed to tell whether players understand it, and no onchain costs were measured.
