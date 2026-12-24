# Can building a chart help it survive stronger Others?

> In this December 15, 2026 study, raising max Health also filled the new capacity.
> [House training](../../../mechanics/encounters.md#3-how-an-option-resolves) now leaves it empty.

**Story upgrades reversed the incentive to rush.**
Without upgrades, following the ruler and seeking stories won 9.2% of runs, compared with 10.9% for taking a shortest route.
With generous upgrades, seeking stories won 21.4% and rushing won 16.0%.
Both routes took upgrades whenever they visited a story.
The gain from seeking stories was 5.4 percentage points in each of two samples, with a pooled 95% interval of +3.9 to +6.8 points.

## What changed

We kept the [exit shops](exit-healing.md), independent story chance of 12 in 60, and one turn per map number.
Every planet on the Other's chart gained 12 Damage on maps 4–5 and 24 on maps 6–7, relative to its starting stats.
The first three maps stayed the same.
The Other acts first and draws Damage with probability Damage divided by the sum of Damage and Healing.
Raising Damage increases both the frequency and size of those hits.

With no player upgrades, ruler wins were 33.8% without scaling, 34.9% raising only the Other's Health, 24.2% raising all four stats, 9.3% raising Damage and Health, and 9.2% raising Damage alone.
Each comparison uses the same two increases and the same route policy.
With generous player upgrades and no scaling, ruler wins rose to 57.5% and aggressive wins to 20.5%.
The harder maps bring those rates down while leaving a way to recover through building the chart.

## Which upgrades helped?

Each story gave a free upgrade to one lit planet for the rest of the run.
Two steps add 24 Health, 24 Damage, 24 Healing or 12 displayed Fortune to each named stat.
Extra Health raises current and maximum Health together.
This is a generous test of how much progression could matter.
It leaves the cost, variety and targeting of individual house offers open.

| Story reward against stronger Others | Ruler wins | Median final Light |
| --- | ---: | ---: |
| None | 9.2% | 535 |
| Damage and Healing | 9.5% | 702 |
| Fortune | 11.5% | 615 |
| Health | 13.7% | 700 |
| Health and Fortune | 19.0% | 811 |
| All four, one step | 15.3% | 811 |
| All four, two steps | 21.4% | 1,084 |

Damage and Healing affect the Other's chart.
They increased Light, but the change in wins was only +0.3 points (95% interval −0.8 to +1.4).
Health and Fortune raised wins by 9.8 points (+8.4 to +11.3).
Some of this benefit may come from the immediate Health gain.

## Where the balance still falls short

With two steps in all stats, aggressive play won 4.4% and finished with median Light of 298.
Ruler play won 4.90 times as often with 3.64 times the median Light.
Refusing paid healing dropped ruler wins to 2.2%.
Switching to the ruler improved both maps cleared and Light in 77.9% of three-run sequences, below the [80% goal](README.md#targets-for-a-fully-unlocked-chart).
Repeating attacks did so in 37.7%.

The usual route won only 7.25% despite taking the same generous rewards.
It prioritizes preserving Health in the next encounter and can take long paths.
Only the policy seeking nearby stories early and then heading for the exit reached 21.4%.
Selling gains early also lifted aggressive wins to 6.2% and reduced the median Light ratio to 2.89.

## How to read the data

We ran the comparisons on seeds 101011 and 101012 after exploratory tests on seeds 101001–101003.
Each comparison uses 480 fully unlocked charts and five matched starts per chart per strategy.
The [exit methods](exit-methods.md) describe the isolated simulator, fixed shop prices, turn choices and forecasts.
For 9,600 paired starts we checked that changing the Other's Damage left the first three maps' completion, relational counts, relational Light, story counts and shop spending unchanged.
Intervals use 10,000 paired resamples of whole charts.

- **Build** takes a directly reachable story whenever possible through map 5, otherwise following a shortest route.
  The existing policy breaks ties among eligible planets randomly because they give the same immediate change in lit planets, Health and Light.
  **Skip** visits stories using the same policy and leaves without an upgrade.
  **Flat** keeps the Other's original stats, **Rush** takes shortest routes throughout, and **Usual** uses the ordinary survival forecast throughout.
- **Defense** grants Health and Fortune, and **Actions** grants Damage and Healing.
  **Other gains** varies the Other's stats with no player upgrades.
- Players save sales until the seventh shop, with no victory bonus.
  Each lit planet can sell one gained step for 96 Light, trying Healing, Damage, Fortune and Health in order and keeping current Health positive.
  **Early** also sells on maps 1–6 whenever the player makes no healing purchase.
  Selling and buying cannot happen on the same visit.
