# Light, healing and survival in Space Prince

Research report · December 13–15, 2026 · [Original question #95](https://github.com/kronosapiens/SpacePrince/issues/95) · [House proposal #100](https://github.com/kronosapiens/SpacePrince/issues/100) · [Exit shop proposal #101](https://github.com/kronosapiens/SpacePrince/issues/101)

> The exit shops tested here sold group healing.
> [The Crossing](../../../mechanics/MECHANICS.md#10-health-and-recovery) kept the timing and now restores up to 24 Health on one planet per purchase.

**The strongest evidence is that spending Light on Health makes following the ruler pay off.**
In the latest simulation, following the ruler won 23.25% of runs, always attacking won 3.75%, and following the ruler while declining paid healing won 2.17%.
The biggest uncertainty is whether a player can discover that connection in three runs.

Consider the last fork on a map with 240 Light and several injured planets.
The player can leave now and spend 180 to restore one planet.
Earning another 96 would put a group heal within reach.
With 336 already in hand, the same player might protect a planet, leave early, or stay to improve the score.
That fork brings together the questions behind the research.

| When working on… | Start here |
| --- | --- |
| Planet stats and recovery | [Why the first purchase felt weak](#why-the-first-purchase-felt-weak) |
| The map and shop | [Where the money goes](#where-the-money-goes) and [why separate shops from stories](#why-separate-shops-from-stories) |
| Later maps and house offers | [What makes a story worth visiting](#what-makes-a-story-worth-visiting) |
| Turn choices and route length | [When to stay](#when-to-stay) |
| Selling upgrades and finishing a run | [What a planet is worth at the exit](#what-a-planet-is-worth-at-the-exit) |
| Onboarding and evaluation | [What players might learn](#what-players-might-learn) and [how to read the evidence](#how-to-read-the-evidence) |

## What players might learn

We started by asking how quickly an aggressive player should lose.
Killing attackers by map 2 tended to kill players following the ruler too.
The early [full-chart experiments](README.md#2026-12-13--playtest-baseline) also showed the limits of asking for three times the distance.
Attackers averaged 3.49 maps in a seven-map game.

We kept the threefold goal for **win rate** and **median Light left after spending**, including losses.
For a more immediate signal, start with an aggressive run and give the same Prince two more attempts.
Count a success when either attempt beats the first on **both maps cleared and Light remaining in that same run**.
Compare switching to the ruler with continuing to attack.

| Measure on a fully unlocked chart | Target | Latest simulation |
| --- | ---: | ---: |
| Improve both after switching | ≥80% | 78.55% |
| Improve both while still attacking | ≤40% | 36.26% |
| Win when following the ruler | 15–25% | 558 of 2,400 · 23.25% |
| Win when attacking | ≤5% | 90 of 2,400 · 3.75% |
| Win rate ratio | ≥3× | 6.20× |
| Share of win advantage lost without paid healing | ≥50% | Entire lead lost · 52 wins without purchases |
| Median final Light ratio | ≥3× | 959.5 versus 272 · 3.53× |

**Going farther is the harder part.**
After switching, 96.8% of sequences included a higher score and 80.6% included a longer run.
Only 59.6% improved both on the second run alone.
The third attempt matters.
A more generous victory payout could improve scores while leaving the obstacle to discovery in place.

These numbers describe the feedback available to a simulated player given a strategy.
The [earlier twelve-house study](stories.md#does-building-still-matter) also followed 480 new Princes through unlocks and found 76.0% improved after switching versus 32.7% after continuing to attack.
It used earlier offers and sale prices.
We still lack that comparison for the complete #101 proposal and evidence of what people actually learn.

## Where the money goes

![Map 4 survival was 73% with paid healing and 45% without it, while the share of ruler arrivals able to afford group healing rose from 9% at shop 1 to 91% at shop 6.](2026-12-15/survival-and-light.png)

**The difference in survival becomes visible after the first two shops.**
Following the ruler with and without purchases cleared map 2 in 97.0% and 96.0% of starts.
At map 4 those rates were 73.2% and 44.8%.
Declining purchases can also change later decisions, so the gap measures the value of access to healing across a run.

At the first six exits, the simulated player could restore up to 48 Health on one planet for 180 Light or up to 60 on every injured planet for 336.
The player favored keeping more planets lit, then restoring more Health, then paying less.

| Shop | Ruler arrivals | Median Light for ruler arrivals | Ruler arrivals with 336+ | Aggressive arrivals with 336+ |
| --- | ---: | ---: | ---: | ---: |
| 1 | 2,400 | 144 | 8.9% | 4.4% |
| 2 | 2,327 | 326 | 48.3% | 20.5% |
| 3 | 2,107 | 476 | 71.9% | 35.8% |
| 4 | 1,756 | 651 | 82.9% | 44.1% |
| 5 | 1,387 | 834 | 89.1% | 46.3% |
| 6 | 909 | 968 | 91.4% | 45.5% |

Of 8,492 ruler purchases, 6,373 were group heals and **142 (1.7%) restored the entire chart to full Health**.
An affordable heal can still leave a badly injured planet at risk.
Later shops also see a more successful subset of players.
The 91.4% at shop 6 describes those arrivals, and only 909 of the original 2,400 starts got there.

**A useful place to watch someone play is the second shop.**
The median arrival was just 10 Light short of the group price.
Can the player see that gap at the preceding fork, identify a ruler who might close it and tell which planets a purchase would save?
At the sixth shop, look instead for a reason to keep exploring after recovery is affordable.

## Why the first purchase felt weak

Two different losses looked alike on the chart.
Under the original three Necessity rolls, the player following the ruler lost about 103 Health on entry per encounter on maps 1–2 and only 2 net during the turns.
Raising Damage could also remove a planet before it earned Light.
A player often had little opportunity to influence the largest loss.

A planet at zero originally needed separate recovery.
After letting Light heal it from zero, we tracked restored planets that reached another relational encounter.
With three rolls, 304 of 790 immediately fell back to zero on entry.
With one roll, 6 of 2,098 did.
The [early comparisons](README.md#how-we-got-here) carried unlocks forward across attempts.

The local playtest at `d8e3f1f` raised base Damage by 12 per planet, kept Healing unchanged, reduced Necessity to one Fortune roll per lit planet on both charts and allowed paid recovery from zero.
A miss still costs one sixth of maximum Health.
A planet at zero cannot act.
That change made a purchase more likely to survive the next opening.

Pushing the same stats further made survival difficult even for players following the ruler.
In an [exploratory comparison of 160 starts](findings.md#which-changes-earned-their-place), adding another Damage step cut ruler wins from 19.4% to 6.3%.
Reducing Healing one step instead cut them to 5.0%.
We shifted attention to when players could earn Light and spend it.

**Timing still mattered.**
On that branch, skipping just the first early purchase changed mean distance by about 0.03 maps in favor of buying, with a 95% interval from −0.06 to +0.12.
Skipping paid healing throughout cut ruler wins from 197 to 113 in 1,200 starts.
The [first-purchase replays](README.md#what-did-the-first-purchase-buy) allowed later spending.
Saving for another shop and refusing all recovery answer different questions.

## Why separate shops from stories

Three earlier results explain the move away from houses that also sold healing.

- **Access mattered more than bigger offers alone.**
  In a [matched comparison](findings.md#can-the-expanded-menus-stand-alone), expanded menus alone raised switching success from 65.3% to 66.8%.
  Placing healing between relational encounters brought it to 78.3%.
  Also doubling the Light earned from Heal brought it to 85.6%.
  That version met the numerical goals, at the cost of prescribing encounters along the route and changing how the ruler rewards Heal.
- **The twelve houses could remain equally likely.**
  When houses still sold recovery, [individual menus](twelve-houses.md#what-happened-with-individual-menus) reached 76.5% against 76.6% for weighted house rolls.
  The [nine sellers in #100](house-economics.md) eventually reached 77.8%, with 23.8% ruler wins and 4.0% aggressive wins.
  The attraction of a separate shop was giving players a known destination and freeing each house to offer a story choice.
  The small difference between those figures and #101 comes from different experiments.
- **A safe exit made rushing powerful.**
  With the first [exit shops and placeholder stories](exit-healing.md#why-rushing-is-still-too-good), a shortest route won 36.8% versus 14.8% for the route that prioritized expected survival at the next encounter.
  The same comparison under #100 gave 21.9% and 22.0%.
  Moving recovery created a new problem worth testing whenever story rewards or later encounters change.

The latest study kept the paths and rolled ordinary encounters independently, with 12 chances in 60 of a story, equal odds for each house and ordinary ruler rewards.
The shop replaces the last encounter.
The proposed exception preserves the fourth relational encounter of a new Prince’s fixed opening before the first shop so the Sun can unlock.
In an [earlier test with new Princes](exit-healing.md#discovery-and-the-next-playtest), removing that encounter lowered switching success from 73.8% to 70.2%.

## What makes a story worth visiting

The experiment that changed the incentive to rush paired stronger Others with a way to develop the Prince’s chart.
Each of the Other’s planets gained 12 Damage on maps 4–5 and 24 on maps 6–7 relative to its starting stats.
This raised both the chance of choosing Damage and the size of the hit.

| Ruler play against stronger Others | Seek nearby stories through map 5 | Take a shortest route |
| --- | ---: | ---: |
| Stories give no upgrades | 9.2% wins | 10.9% |
| Stories give two steps in all four stats to one planet | 21.4% | 16.0% |
| Earlier twelve individual menus, separate sample | 22.5% | 17.1% |

The [upgrade experiments](growth.md#which-upgrades-helped) separated the effects.
Giving only Damage and Healing increased median Light from 535 to 702 but barely moved wins, from 9.2% to 9.5%.
Those actions affect the Other’s chart.
Giving Health and Fortune instead raised wins to 19.0%.
A Health gain also raises current Health, so part of that effect may be immediate relief.

**A good test of a story is whether the same offer looks different on an injured chart.**
At Labor, one planet can gain 36 Health and 12 Damage, or each lit planet can gain 12 Health, 36 Damage and 6 Fortune while taking 24 tension.
The group gives up 12 current Health per planet before occupant adjustments.
In [replays of the latest offers](routes.md#a-playtest-with-guaranteed-rewards), taking the group choice added 18 final Light on average across 560 healthier visits and cost 61 across 596 injured visits.
It still won slightly more often in both groups.
Creativity showed a similar score reversal, +47 and −27.
The 65% split describes the analysis and the simulated player’s preferences.
There is no Health threshold on those offers.

Across Creativity, Labor and Transformation, changing the response changed whether the run was won in 13.0% of 3,496 visits with a choice.
Replays held the state, seed and subsequent strategy fixed.
Later routes and purchases could diverge.
A [Fortune gamble at Transformation](routes.md#should-transformation-be-a-gamble) gave no consistent score advantage.
Making the alternative cost Light left only one legal response on 197 of 724 visits.

For individual offers, see the [twelve earlier menus](stories.md#offers-in-the-preview) with the [revisions to Creativity and Labor](routes.md#two-story-changes-to-try).
The [interactive examples](2026-12-15/story-preview.html) illustrate the earlier menus and selected outcomes, including unusually large differences.

## When to stay

In [11,616 replays on maps 4–7](routes.md#the-value-of-a-turn), choosing moves that valued a point of remaining Health as much as a point of Light saved 64 Health at a cost of 28 Light on average.
That roughly offset the average loss on entry.
These were alternative moves from the same encounter openings under earlier story offers.

In the latest full runs we tested a smaller sacrifice, giving up one Light to save more than two Health.
This changes the simulated choice of move and can also change later route forecasts.

| How the player chooses a move | Improve within two tries | Win | Median final Light |
| --- | ---: | ---: | ---: |
| Maximize immediate Light | 78.55% | 23.25% | 959.5 |
| Protect Health only while holding at least 336 Light | 80.28% | 25.17% | 1,029.5 |
| Protect Health throughout | 83.87% | 27.71% | 1,137.5 |

The first rule falls short of the 80% goal.
The second just passes it and slightly exceeds the 25% win target.
The paired improvement was 1.74 percentage points, with a 95% interval of +0.97 to +2.49.
The estimate of 80.28% itself spans 79.03–81.56%.
Keep the original strategy visible when judging a change, since a more skilled player can make the same rules look easier.

**Exploration has a score benefit and a survival cost.**
With Health protected throughout, taking an extra encounter whenever possible on maps 3–6 raised median Light from 1,137.5 to 1,255 but cut wins from 27.71% to 18.71%.
Taking it only when healthy earned 1,176 and won 27.13%.
Taking it only when the forecast suggested it would bridge the gap from a single to a group heal earned 1,166 and won 28.13%.
That last win difference was small and uncertain, from −0.13 to +0.96 percentage points.

The [earlier replay of individual forks](exit-healing.md#when-does-one-more-encounter-pay) found a larger benefit in the 869 positions where another encounter looked likely to fund recovery.
The later comparison includes all starts, even those that never presented that opportunity.
The rules and routes also changed.
Both comparisons are useful when deciding whether to show a shortfall on the map.

## What a planet is worth at the exit

A [flat victory bonus](exit-healing.md#map-7) gave an injured player something to lose by risking the last detour.
Selling upgrades ties the reward to what the player built and which planets are still lit.
Paying a flat 96 throughout created another way to finance healing.
Four early sales could cover the next group purchase without earning any more Light.

In a [matched price comparison](routes.md#selling-an-upgrade), aggressive players selling whenever they skipped a purchase won 7.4% at the flat price.
Requiring more upgrades per early sale brought that to 5.7%.
Paying 12 on maps 1–2, 24 on 3–4, 48 on 5–6 and 96 on 7 brought it to 3.8%.
That comparison used smaller group heals and reduced entry damage.
With the latest rules, frequent selling yielded 4.29% aggressive wins and a 3.22× median Light advantage for ruler play.

The latest simulation allowed one gained step per eligible lit planet per visit, respecting the stat minimum and keeping the planet above zero Health.
An upgrade is 12 in a stat or 6 displayed Fortune.
With sales saved for map 7, the 558 ruler wins had a median payout of 384 Light, equivalent to four planets.
The run ended after selling all eligible steps, with no additional victory bonus.

**Two decisions remain open.**
Sales and purchases were mutually exclusive in these tests.
At the third shop, letting a player with 312 Light sell a step and immediately spend 336 would change the choices at the preceding fork.
Compare those rules on the same starts before relying on the published rates.
The data also cannot tell us whether players would prefer individual sales or one action showing each planet’s contribution at the end.

## How to read the evidence

The [experiment index](README.md) preserves the studies in historical context.
Only the initial planetary and recovery changes and earlier house tuning are in the local playtest at `d8e3f1f`.
The shop, story and progression results came from isolated simulations.
Earlier recommendations in the linked notes describe the version tested at that time.

- **Runs.** The main comparison used seed `103022`, batch `predictable`, setting `Two changes`.
  The [same batch](replay/batches.json) includes `After saving`, `Protect Health`, `Sell often` and the route variants.
  All used 480 fully unlocked charts with five starts each.
  The player sought directly reachable stories through map 5, otherwise followed a shortest route and used forecasts to break ties.
  Both strategies used the [same story preferences](stories.md#how-to-read-the-experiment).
- **Purchases.** Measure affordability using Light on arrival, before spending, among runs reaching that shop.
  For the share of purchases that fully restore the chart, divide the number restoring all missing Health by all healing purchases across runs.
  The no-purchase comparison still allows spending on stories.
- **Uncertainty.** All 60 ordered triples of different starts per chart count, including first-run victories.
  They reuse the same runs.
  For the switching intervals above we resampled 480 whole charts together across strategies 5,000 times with NumPy’s default random generator, seed `103025`, and took the middle 95%.
  The route comparisons use 3,000 paired resamples.
  These intervals describe sample variation after exploring many alternatives.
- **Revisiting a decision.** Compare alternatives on the same chart and game seeds with the same route and spending preferences, then check on fresh charts.
  The [baseline commands](README.md#reproducing-the-baseline) reproduce the earlier client comparison only.
  The [archived replay](replay/README.md) runs the later route experiments in a temporary copy of the historical client.
  The [exit methods](exit-methods.md) and [latest experiment notes](routes.md#reading-the-data) explain which rules changed.

The most informative playtest would follow a new Prince for three runs without prescribing a strategy.
At a fork, ask what the player expects to buy, what the next ruler pays for, and what they risk by staying.
Their answers can distinguish a price that is too high from a purchase they never realized was available.
