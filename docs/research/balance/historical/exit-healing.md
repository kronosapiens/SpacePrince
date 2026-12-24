# Should healing be at the end of each map?

> This December 15, 2026 study allowed one purchase per exit, including a group heal.
> [The Crossing](../../../mechanics/MECHANICS.md#10-health-and-recovery) now allows repeated restores of one planet at a time.

**Yes for a playtest, with one concern about rushing.**
At a visible exit, a player with 240 Light can already heal one planet.
If the next ruler offers a good chance of earning another 96, a detour could buy healing for the entire chart.
That decision improved both survival and score in the simulator.
Once a player can afford the larger purchase, an injured chart is usually better off leaving.

## The experiment

On maps 1–6 the last node offers one purchase or free passage.
Spend 180 Light to heal one planet by up to 48, or 336 to heal each injured planet by up to 60.
Healing works from zero, caps at each planet's maximum and happens before the next map's Fortune rolls.
On map 7 the same node ends the run.

The other nodes roll independently with 48 chances in 60 of a relational encounter and 12 of a story, with equal odds for all twelve houses.
Only the exit sells Health.
We kept existing stat trades where available and used Leave as a placeholder at four houses.
The new Prince's fixed opening retains its fourth relational encounter before the shop, so the Sun unlocks on schedule.

## When does one more encounter pay?

We replayed 5,471 decisions on maps 1–6 where a player following the ruler could enter the exit now or take one relational encounter and still exit immediately afterward.
We changed that decision once per replay and compared how the whole run ended.
The Light column includes losses.

| Before the decision | Opportunities | Win if leaving | Win after detour | Mean change in final Light |
| --- | ---: | ---: | ---: | ---: |
| Under 180 Light | 1,825 | 39.9% | 36.4% | −46 |
| 180–335, forecast reaches 336 | 869 | 40.7% | 46.0% | +154 |
| 180–335, forecast falls short | 318 | 34.0% | 32.4% | −14 |
| At least 336, under 65% Health | 2,046 | 57.2% | 45.5% | +86 |
| At least 336, at least 65% Health | 413 | 62.7% | 64.2% | +256 |

The middle case is the strongest evidence for the proposed design.
The simulator forecast the gain before committing and actually bought group healing after 80% of those detours.
The improvement in wins was 6.1 percentage points on the first sample and 4.5 on the second, with a combined 95% interval of +2.3 to +8.4.
The matched replays reuse runs, and these are conditional results from positions reached by taking short routes.
On the second sample, simply taking one extra encounter whenever the exit was reachable and the player held 180–335 Light raised ruler wins from 34.3% to 36.1% over all starts.
Players would have the ruler and prices to judge the opportunity themselves.

## Why rushing is still too good

The full-chart results compare 480 charts with five starts per strategy on each.
The usual evaluator favors the next encounter most likely to preserve the chart.
Rushing always takes a shortest route and uses the same evaluation to break ties.
Both play the same way inside encounters.
These numbers exclude victory bonuses.

| Rules | Ruler wins, usual route | Ruler wins, rush | Attack wins, usual route | Attack wins, rush |
| --- | ---: | ---: | ---: | ---: |
| [House menus in #100](https://github.com/kronosapiens/SpacePrince/issues/100) | 22.0% | 21.9% | 2.7% | 5.1% |
| Exit healing and victory on arrival | 14.8% | 36.8% | 2.0% | 6.5% |
| Exit healing and three final turns | 12.3% | 31.8% | 1.3% | 5.0% |
| Exit healing and seven final turns | 7.8% | 24.2% | 0.6% | 3.3% |

Exit healing made the shortest route much safer.
Rushing raised ruler wins by 22.1 points (95% interval +20.0 to +24.1) and changed mean final Light by less than one point.
On #100, rushing changed ruler wins by −0.1 points.
Even breaking ties between shortest paths at random won 34.5% with exit healing.

**The larger purchase gets easier to afford as encounters get longer.**
Among rushing ruler runs, median Light on arrival rose from 120 at exit one to 373 at exit three and 965 at exit six.
By the sixth exit, 90.9% of arrivals could pay 336.
Skipping paid recovery throughout dropped rushing wins from 36.8% to 3.7%, so healing still mattered.
The concern is how often the shortest path already pays for it.
With only the group purchase, rushing ruler wins rose to 38.6%.
The simulator spent on the single heal whenever that was the only way to buy Health, even when saving would have helped later.

Chasing Light while healthy until holding 672, then rushing, brought wins down to 29.1% but raised median Light on wins from 1,215 to 1,590.
Players pursuing a brighter star do have a reason to explore.

## Map 7

**I would try a victory node worth 480 Light first.**
It gives the player something to risk on the last detour, since a failed run keeps Light earned up to the loss.
In 447 final decisions, the player could take victory immediately or enter one more relational encounter.

| Chart Health before the detour | Cases | Lost by staying | Mean extra Light with +240 for victory | With +480 |
| --- | ---: | ---: | ---: | ---: |
| Below one third | 181 | 61.3% | +89 | −59 |
| Middle third | 143 | 9.8% | +315 | +291 |
| At least two thirds | 123 | 0.8% | +407 | +405 |

The direction of the tradeoff at 480 held in both samples.
This is a comparison of scores for the same decisions, so it cannot predict how people respond to seeing a bonus.
With immediate victory, 104 of 884 rushing ruler wins skipped every relational encounter on map 7.

A seven-turn final encounter with a 120 Light bonus is a useful comparison.
It met all seven numerical targets for rushing, including 80.6% improving after switching and 39.9% while continuing to attack.
It left the usual route at only 7.8% ruler wins.
Using that one route to declare the game balanced would miss the central problem.

## What if every shop buys stats?

We tried letting each lit planet sell one stat step for 96 Light per visit, including at the last shop, with no victory bonus.
Five planets could typically sell at victory, matching the 480 Light comparison.
Keeping a planet lit now matters even after the last encounter.
But selling four steps early pays 384 Light, enough for group healing at the next shop even if the player earns nothing on the way.

The sale comparisons use the same 480 charts and five starts per strategy.
These are the shortest routes, where early sales most helped aggressive play.
Switching measures whether one of the next two ruler runs improved on the first aggressive run in both maps cleared and Light.

| When the player sells | Attack wins | Ruler wins | Median Light ratio | Switching | Median sale at victory for ruler |
| --- | ---: | ---: | ---: | ---: | ---: |
| Wait until map 7 | 6.5% | 36.8% | 4.26× | 80.2% | 480 |
| Whenever skipping a purchase | 19.3% | 46.2% | 2.19× | 68.8% | 480 |
| Same, limited to once per planet per run | 18.8% | 45.9% | 2.47× | 67.8% | 0 |
| Same, price of 12 times the map number, no lifetime limit | 10.4% | 39.8% | 2.99× | 77.3% | 420 |
| Only sell gains above starting stats | 7.1% | 37.3% | 3.64× | 78.3% | 0 |

The usual route also lost much of the reward for switching when early sales were available at 96 Light, falling from 76.8% to 71.0%.
Restricting sales to gains protected the advantage of ruler play, but 859 of 896 rushing ruler wins had nothing eligible to sell at the end.
Even without earlier sales, 715 of 884 wins ended without any stat above its starting value.
Story rewards would need another look for that version.

Selling also changes the last detour.
With sales saved until map 7, one more encounter was worth an average of +4, +64 and +263 Light across the three Health groups above.
Charts below one third Health risked an average sale of only 305 Light.
Despite losing 61% of those runs, the extra encounter roughly broke even on score.

## Discovery and the next playtest

On fully unlocked charts, the [target](README.md#targets-for-a-fully-unlocked-chart) is to beat an aggressive first run on both maps cleared and Light remaining in one of the next two attempts.
The goal is at least 80% when switching to the ruler and at most 40% while continuing to attack.

| Version | Switch | Keep attacking | Ruler wins |
| --- | ---: | ---: | ---: |
| #100, usual route | 77.7% | 37.0% | 22.0% |
| Fixed prices, victory on arrival | 76.2% | 36.6% | 14.8% |
| Fixed prices, +480 for victory | 76.7% | 37.7% | 14.8% |
| Same +480, rushing | 80.3% | 41.8% | 36.8% |
| Rising prices, +480 for victory | 79.5% | 38.3% | 17.8% |
| Same rising prices and bonus, rushing | 81.6% | 41.8% | 40.9% |

Rising prices offered 36 Health on one planet for 108 Light or 60 each for 180, adding 24 and 48 Light respectively per later map.
Without a bonus, switching reached 80.0% on the first sample and 77.7% on the second.
On 480 new Princes with unlocks carrying forward, switching without a bonus reached 81.5% for #100, 73.8% for fixed prices and 79.4% for rising prices with the usual routes.
Replacing the fourth encounter of the fixed opening outright dropped the fixed-price result to 70.2%.

For a first playtest, show the exit prices from the start of each map.
Look for players choosing an extra encounter to fund a specific purchase, rushing when hurt and deliberately risking a win for more Light.
Before adopting the change, test whether the last two maps still give players who can already afford healing a reason to explore.
The [exit study methods](exit-methods.md) describe the simulated story options, pricing tests and route policies.
