# When is one more encounter worth it?

> The December 15, 2026 routes assumed group healing and tested rising sale prices.
> [The Crossing](../../../mechanics/mechanics.md#10-health-and-recovery) now restores one planet per purchase and pays 12 Light per released gain.

The player can already give up a little Light during a turn to preserve a lot of Health.
That makes an extra encounter worth considering when it could pay for a group heal, or when the chart can afford the risk of chasing a high score.
I would playtest lower payouts for early sales, sharper choices at Creativity and Labor, and the existing damage and recovery rules.

## Selling an upgrade

Keep the price in stats at one gained step per eligible lit planet per shop.
Try paying **12 Light on maps 1–2, 24 on 3–4, 48 on 5–6 and 96 on 7**.
Selling four upgrades at the first shop would bring in 48 Light, down from 384.
The player could cover a small shortfall for the next shop while still having a good reason to carry those upgrades to the end.

In the first comparison, both strategies sold whenever they skipped a healing purchase.
Each row used the same 2,400 starts.
The ratios compare median final Light across all runs, including losses.

| What the shop pays | Aggressive wins | Ruler wins | Light ratio |
| --- | ---: | ---: | ---: |
| 96 per step throughout | 7.4% | 24.3% | 2.45× |
| 96 for three steps on maps 1–2, two on 3–6, one on 7 | 5.7% | 22.2% | 2.78× |
| 12, 24, 36, 48, 60, 72, 96 per step | 4.3% | 22.0% | 2.85× |
| Double the payout every two maps | 3.8% | 21.5% | 3.05× |
| Also require two steps before map 7 | 4.0% | 20.9% | 3.26× |

The extra restriction bought little protection against aggressive play.
The comparison used a smaller group heal of 48, entry damage only on the first two relational encounters per map, and a paid alternative at Transformation.
Later comparisons restored the 60 group heal and ordinary entry damage.

## The value of a turn

We replayed 11,616 relational encounters on maps 4–7 from the same starting positions and random draws.
Each began on a run that maximized immediate Light.
The chart lost 64 Health on average upon entry.

| What the player favors | Mean Health left across the chart | Mean Light earned |
| --- | ---: | ---: |
| Most immediate Light | 228 | 254 |
| Most lit planets, then Light | 242 | 243 |
| Give up 1 Light to save more than 1 Health | 292 | 227 |
| Give up 2 Light to save more than 1 Health | 307 | 196 |

The third approach gave up 28 Light to retain 64 Health on average, using unrounded numbers.
The next 15 Health cost another 30 Light.
These are preferences for choosing a move, with ties going to Light.
There is no exchange during play.
The simulator estimates the immediate outcome of every legal planet and action and favors keeping the run alive.
In full runs this also affects forecasts and later routes.

On 1,500 matched starts with a Fortune gamble at Transformation, always taking an available detour cut wins from 21.7% to 14.0% when maximizing Light.
Valuing Health equally raised those rates to 28.3% and 20.2%.
Halving entry damage from the third relational encounter on each map raised them again to 29.9% and 22.3%.
That narrowed the penalty by only 0.6 percentage points.
Making every encounter easier would also help players who already leave quickly.

## Two story changes to try

Use the [previous menus](stories.md#offers-in-the-preview) for the other ten houses and keep the existing special responses.
Health gains raise maximum and current Health before tension.
The table shows base amounts before adjustments for occupants.

| House | A · One lit planet | B · Each lit planet |
| --- | --- | --- |
| Creativity | +60 Damage, +24 Health, −12 Healing | +12 Healing, +6 Fortune, 12 tension |
| Labor | +36 Health, +12 Damage | +12 Health, +36 Damage, +6 Fortune, 24 tension |

At Creativity the player can specialize one planet or spread Healing and Fortune across the chart.
At Labor the group gains strength but loses 12 current Health per planet before adjustments.
In two samples with the gamble at Transformation, Labor's group choice earned an average of 48 and 36 more final Light at or above 65% chart Health.
Below that mark it cost 19 and 33 Light.
The group still won somewhat more often in both samples even when injured.
The reversal concerns score.
The 65% cutoff is a way to analyze the results and guide simulated decisions.

### Should Transformation be a gamble?

We tried letting a planet roll its current Fortune for +72 Health, +18 Fortune and +60 Damage, taking 48 tension on failure.
The alternative gives every lit planet +6 Fortune.
The player usually risks the planet with the highest Fortune only at 65% chart Health or above, with at least 24 Fortune out of 60 and more than 48 Health.
Across two samples, betting earned 12 extra final Light on average in one and lost 5 in the other.
Wins fell by 2.8 and 0.5 percentage points.
A guaranteed inheritance for 72 Light left only one legal response on 197 of 724 visits.

The gamble seems optional.
In 1,500 matched starts, replaying different responses at Creativity, Labor and Transformation changed whether the run was won on 10.0% of visits with the [earlier offers](stories.md), 12.1% with just Creativity and Labor revised, and 12.6% with the gamble added.
Median differences between the highest and lowest final scores grew from 172 to 205 to 214 Light.
These compare visits with at least two legal responses.
Different menus can change which visits are reached, so these are descriptive comparisons.
Within each visit we kept the starting state, seed and later strategy fixed and changed only the response.

## A playtest with guaranteed rewards

We tested the two revised houses and rising sale prices together on 480 fully unlocked charts with five starts each.
Transformation kept its [earlier guaranteed offers](stories.md#offers-in-the-preview).
Aggressive play on the ordinary route won **3.75%** and finished with median Light of **272**.
Maximizing Light while following the ruler won **6.20×** as often and retained **3.53×** the median Light.
When both sold at every opportunity before map 7, aggressive wins stayed at 4.29% and the Light ratio was 3.22×.

For a more cautious player we tried giving up 1 Light when that would preserve more than 2 Health.
The player can apply that preference throughout, or only on turns when holding at least 336 Light.
The latter rule switches back to maximizing Light after spending below 336.

| Turn preference on the ordinary route | Wins | Wins without paid healing | Median final Light | Improve within two tries |
| --- | ---: | ---: | ---: | ---: |
| Maximize immediate Light | 23.25% | 2.17% | 959.5 | 78.55% |
| Protect Health when holding 336 Light | 25.17% | 3.21% | 1,029.5 | 80.28% |
| Protect Health throughout | 27.71% | 3.63% | 1,137.5 | 83.87% |

Improving means clearing more maps **and** finishing with more Light than the first aggressive run in at least one of two subsequent runs.
Continuing to attack improved both in 36.26% of sequences.
The simple saving rule came closest to the [targets](README.md#targets-for-a-fully-unlocked-chart), just above the 25% win ceiling.
Maximizing immediate Light still falls short of 80% on the original measure.
These are simulated strategies and cannot tell us whether players will discover the tradeoff.

On this sample, **Creativity** returned 47 more final Light on average for the group choice on healthy charts and 27 less below 65%.
At **Labor** those figures were +18 and −61.
The stronger evidence at Labor comes from seeing the same pattern across the other samples.
We should test whether players can anticipate these differences from the offers.

### How far to push

The ordinary route takes an adjacent story when available through map 5 and otherwise follows a shortest route, using forecasts to break ties.
On maps 3–6, a player about to exit can instead take one adjacent relational encounter that leads straight to the exit, then resume normal play.
The player considers this once per map and favors the highest forecast Light.

| Take the detour | Wins | Median final Light | Median Light among wins |
| --- | ---: | ---: | ---: |
| Never | 27.71% | 1,137.5 | 1,556 |
| At 65% Health or better | 27.13% | 1,176 | 1,704 |
| When it could fund the group heal | 28.13% | 1,166 | 1,564 |
| Whenever possible | 18.71% | 1,255 | 1,901 |

All four rows protect Health throughout.
Taking every detour while maximizing Light won only 14.71%.
The 4.0 percentage point improvement from protecting Health on those routes has a paired 95% interval of +2.6 to +5.3.
Detouring to fund healing means holding 180–335 Light and expecting to reach 336.
Its win difference from the ordinary route was small and uncertain (+0.42 points, interval −0.13 to +0.96).
Winning runs can differ across policies, so differences among winners alone cannot establish a score gain for a particular player.

I would put the same chart in front of players just short of a group heal and again after they can afford it.
Watch whether they change both their route and the moves they choose during the encounter.
If players keep chasing the biggest immediate Light reward in both positions, check whether they can see how much Health the alternatives preserve before changing entry damage.

## Reading the data

These simulations used a temporary copy of the client at `d8e3f1f` with the [stronger Others and random stories](growth.md), [story policy](stories.md#how-to-read-the-experiment) and [exit shop](exit-methods.md).
A single heal restores 48 for 180 Light and a group heal restores 60 each for 336 on maps 1–6.
By default the player saves all sales until map 7.
The shop permits a sale only if the player makes no purchase on that visit.
One step is 12 in a stat or 6 displayed Fortune.
Maps, purchases and stories can change when a turn preference changes.

- Seed 103020 compares prices, three revised offers and repeated entry damage after exploratory tests on seeds 103001–103012.
  The turn replays use the earlier offers and full entry damage.
- Seed 103021 tests the mixed set with one gamble.
  Route and offer comparisons use its first 300 charts.
  The `bridges` batch compares the original offers (`prior`), two revisions (`guaranteed`) and a paid inheritance (`cost`).
  For the gamble, use `Wait` in the `test` batch on the same first 300 charts.
- Seed 103022 repeats the mixed set on new charts and compares it with the two guaranteed changes on the same charts.
  The [replay guide](replay/README.md) shows how to run the proposed playtest in the `predictable` batch.
  Where only the ruler's turn preference changes, comparisons reuse the same aggressive runs.
  The [earlier interactive preview](2026-12-15/story-preview.html) still shows the earlier offers.

The results use all 60 ordered triples of different starts per chart for the two-try measure.
The intervals use 3,000 paired resamples of whole charts without correction for multiple comparisons.
We measured the difference between B and A on visits where both were legal and the range across all legal responses on visits with at least two choices.
The encounter replays measure Health remaining and Light earned during the same encounters.
