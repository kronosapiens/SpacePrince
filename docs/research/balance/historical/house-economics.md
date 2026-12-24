# Tuning the twelve house menus

> Labor and Transformation sold group healing in this December 14, 2026 experiment.
> Both now [offer training](../../../mechanics/ENCOUNTERS.md#2-the-twelve-houses).

**Playtest group healing at Labor and Transformation, keeping the other ten [earlier menus](twelve-houses.md#a-menu-to-playtest).**
This lets players spend Light on recovery at nine of the twelve houses.
The two new offers improved survival and kept the chance of taking unavoidable tension at the first house close to the earlier menus.
No version reached the [80% target](README.md#targets-for-a-fully-unlocked-chart) on the combined sample of fully unlocked charts.

| House | Stat trade on one planet | Pay to skip | New purchase |
| --- | --- | --- | --- |
| VI Labor | Keep +12 Damage for 36 tension | Keep 72 Light | Heal 36 per planet for 216 Light, or 168 if Mars is at full Health |
| VIII Transformation | Gain 6 Fortune for 48 tension, up from 36 tension | Keep 72 Light | Heal 48 per planet for 240 Light |

At Labor the Mars discount replaces the option to give every lit planet Damage for tension.
Prices precede occupant adjustments and healing works from zero up to each planet's maximum.
Only the simulator used these menus.
The house chance stayed at 23 in 60 on random nodes, with each house equally likely, the existing fixed opening for a new Prince and ordinary Heal rewards.

## What changed on fully unlocked charts?

After one aggressive run, a success requires one of the next two attempts to beat it on both maps cleared and Light remaining.
Each row covers the same 480 charts and 2,400 starts per strategy.
The comparison with the earlier menus uses fresh runs for both sides.

| Menus | Switch to ruler | Keep attacking | Ruler wins | Attack wins | Ruler purchases filling the chart |
| --- | ---: | ---: | ---: | ---: | ---: |
| Earlier menus | 76.2% | 39.2% | 18.9% | 3.0% | 13.2% |
| Transformation alone, 36 Health each for 216, unchanged trade | 77.0% | 39.2% | 21.3% | 3.4% | 14.0% |
| **Labor and Transformation** | **77.8%** | **38.9%** | **23.8%** | **4.0%** | **15.4%** |
| Replace four paid skips and lower prices | 78.6% | 39.2% | 23.8% | 4.2% | 14.8% |
| Replace six free exits and expand healing at VI, VIII and XII | 78.9% | 39.0% | 22.8% | 3.6% | 16.7% |

Labor and Transformation improved switching by 1.5 percentage points over the earlier menus (paired 95% interval +0.4 to +2.7).
Playing to the ruler won 571 times versus 96 for attacking, a 5.95× ratio.
Median Light was 927 versus 228, a 4.07× ratio.
Without buying healing, ruler wins fell to 31 (1.3%).
Skipping healing can also leave a tension trade as the only option, particularly in variants that remove ways to leave.

The six free exits were at III, IV, V, VII, IX and XI.
Replacing them with stat trades and expanding healing gained another 1.1 points over the two-house change (paired 95% interval −0.3 to +2.6).
It also made the first house much more punishing.
On the second sample, 45.8% of ruler starts reached their first house at full Health and had to take tension there, versus 14.5% with the two-house change and 14.6% with the earlier menus.
This counts a choice between taking tension on one planet or all lit planets as unavoidable tension.

On 480 new Princes with unlocks carried forward, switching succeeded for 385 (80.2%) with the two-house change, 374 (77.9%) with the earlier menus and 369 (76.9%) with six free exits replaced.
Continuing to attack succeeded for 36.9%, 36.5% and 32.3% respectively.
These three-attempt sequences answer a separate question from the full-chart target.

## What still limits discovery?

With the two-house change, 22,398 of 28,800 full-chart sequences succeeded.
Of the 6,402 misses, the first aggressive run had already won in 1,152, the better ruler run tied its distance in 2,226 and both ruler runs fell short in 2,244.
Only 780 went farther without also finishing that attempt with more Light.

In 1,948 ties a ruler attempt matched the aggressive run's distance with more Light left.
Of those, 690 tied at four maps and 412 tied at five.
Reaching 80% would take 642 more successes on this sample if no other outcomes changed.

Those 1,102 sequences included 278 distinct ruler runs that tied on distance with more Light.
Replaying all 2,400 ruler starts matched the original maps and Light and let us inspect the last house visited in those 278 runs.
Only 159 of those visits happened on the map where the run ended.

| Last visit | Runs |
| --- | ---: |
| Bought healing | 104 |
| Injured, house offered no paid healing | 101 |
| Injured, unable to afford the least expensive eligible heal | 47 |
| Already at full Health | 26 |

Of the 47 priced out, only seven were short by 24 Light or less.
At Self and Achievement a player could still give up a stat to restore Health.
At The Hidden, 34 of the 36 injured visitors paid to skip the tension trade, and 28 arrived with at least 240 Light.
This suggested testing an expensive heal there.

## Would a tenth seller help?

On 240 fresh charts, Labor and Transformation alone reached 77.0% switching success.
At The Hidden, replacing the group stat trade with 36 Health each for 360 Light, discounted to 312 with Saturn, reached 77.3%.
The difference was +0.2 points (paired 95% interval −0.6 to +1.1).
Raising that heal to 48 each and adding 48 Light to the healing prices at Labor and Transformation reached 77.0%.
We compared both changes against the two-house version on seed 950030.
I would keep The Hidden distinct.

## What to watch in playtests

Ruler play bought healing on 1,135 of 2,416 visits to Labor and Transformation (47%), versus 386 of 1,783 (22%) for attacks.
Both strategies bought it every time it was available and affordable at those houses.
The simulation measures access well, but its preference for immediate survival tells us little about the appeal of investing in Damage or Fortune.
In a playtest, check whether players save Light for these visits and when they willingly take tension over an affordable heal.

## Sampling and checks

The search covered 320 comparisons including repeated controls.
We used 48 charts each from seeds 50953, 459720, 950024 and 950026, and 72 from 950025.
The first batch changed one house at a time across all twelve, varying stat sacrifices, tension, skip costs, prices, healing amounts and joy effects.
Later batches combined offers and varied which houses let the player leave.
We tested 14 settings on seed 950027 and repeated seven on seed 950028, each with 240 charts and five runs per chart.
Combined results pool both samples, including the first one used for selection.
Intervals describe sampling variation and do not adjust for searching many menus.

We used the [same outcome measures](methods.md#matches-and-measurements) as the earlier studies.
We analyzed offer availability and choices on seed 950028, with 1,200 starts per strategy and setting.
The separate new Prince sample uses seed 950029.
