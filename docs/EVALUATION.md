# Evaluating Space Prince

Start with the player decision a balance change should improve.
Compare the change with [`pnpm eval:goals`](#running-the-comparison) and [watch a newcomer play](#reviewing-a-change).

> A successful relational encounter is one in which you generate Light while preserving your ability to generate more Light in the future.

**The main result is mean final unspent Light per start, including losses.**
Light pays for recovery, and the amount left at the end of every journey becomes a star.
Report absolute Light alongside ratios and completion rates so the cost of rushing past scoring opportunities stays visible.

## What players should learn

1. **Read the ruler.**
   Someone who always attacks should usually run short of Light at the first two Crossings and lose soon enough to try a different approach.
   The opening should let a newcomer see a scoring opportunity, experience a purchase and connect an early loss to a decision they can change.
2. **Protect the ability to respond.**
   A smaller reward can be worth taking to keep another planet lit.
   Players should learn to anticipate propagation on both charts and to recognize when one hit could take out several planets.
3. **Spend to keep earning.**
   Recovery should leave real choices about whom to restore, what to release and what to save.
   Spending Light wisely should usually pay for itself in future earnings.
4. **Develop a chart.**
   Training costs something now and pays off as the Other grows stronger.
   An undeveloped chart should increasingly struggle to earn enough to recover.
   The best exchange at a house should depend on the planets, their condition and the strategy emerging in this run.
   Preserve recognizable planetary strengths and several viable approaches.
5. **Choose which risks to take.**
   Later encounters should offer more Light and place more Health at risk.
   A wounded player has a reason to hurry to the Crossing, and a healthy one has a reason to stay.

Keep the [design intent](intent.md) visible during review.
A curious newcomer should learn the chart through play, with room for the mystery of a [timeless cosmic fable](writing/README.md).
The twelve houses should offer distinct decisions through familiar controls.
Check that the human gesture in each scene makes sense alongside the exchange.
Favor simple onchain state, exact arithmetic in the existing steps of 12 and visible consequences.
Show everything already determined before commitment and use existing pauses for fresh randomness.

## Working targets and reference results

The v1 reference results use the rules merged in [#103](https://github.com/kronosapiens/SpacePrince/pull/103) at `36b44e3`.
Score the first seven measures separately for a fully unlocked chart and a new Prince starting with the Moon.
The last two compare three-run sequences with unlocks carried forward.

| Objective | Measure | Target | Full chart | First run | Three runs |
| --- | --- | ---: | ---: | ---: | ---: |
| Light | Ruler / attack mean Light | ≥3× | 3.04× | 4.94× | |
| Light | Ruler outscores attack | ≥90% | 94.1% | 92.3% | |
| Survival | Attack reaches IV | ≤30% | 90.5% | 77.5% | |
| Survival | Ruler reaches IV | ≥70% | 94.3% | 85.7% | |
| Survival | Gap removed by recovery | ≥50% | 97.8% | 90.8% | |
| Training | Planned over no training | ≥50% | 62.8% | 82.1% | |
| Training | Planned over random | ≥10% | 10.8% | 19.0% | |
| Learning | Improve after switching | ≥80% | | | 69.0% |
| Learning | Improve while attacking | ≤40% | | | 47.8% |

Mean final Light was **2,920 vs 961** on full charts and **1,745 vs 353** on first runs, ruler play first.
The full-chart advantage in reaching IV was only 3.75 percentage points.
Covering missed restores reduced that gap to 0.08 points.
The large percentage removed describes a very small survival advantage.
Read all three survival measures together.

## Comparing trade-offs

**Distance from targets** is a one-sided, normalized root mean square error (RMSE).
Lower is closer and zero means every scored target was met.
Use the same method and sample for paired comparisons.

1. Express each target as a minimum.
   For example, at most 30% of attackers reaching IV means at least 70% losing before IV.
2. Divide the amount missed by the target, with a floor of zero and a ceiling of one.
   Against 3×, a ratio of 2.7× misses by 10% and 4× contributes zero error.
   Inspect any unavailable comparison (`n/a`), since a nonpositive denominator counts as a full miss.
3. Average the squared errors within each of Light, Survival, Training and Learning.
   The first three give both rosters equal weight.
   Learning counts each sequence once.
4. Average those four results, take the square root and multiply by 100.
   Each objective has one quarter of the weight, even when it has more measurements.

The reference distance is **23.41**.
The four individual distances are 0.00 for Light, 44.86 for Survival, 0.00 for Training and 13.41 for Learning.

For example, suppose the only misses are full-chart ruler survival at 65%, improvement after switching at 75% and improvement while attacking at 45%.
Bringing those three rates to 70%, 80% and 40%, while full-chart paired Light wins slip from 90% to 89%, improves the distance from **3.96 to 0.28**.
That one-point miss is worth discussing alongside the gains.

Squaring emphasizes large misses.
Averaging can hide a regression, and the score gives no credit for gains beyond a target.
For example, a change could improve the ratio by reducing both players' Light or weaken the value of training while it still clears 50%.
Always describe the gains and costs before recommending a change.

## Running the comparison

Explain what should improve, why and which earlier decisions might change.
Choose the controls and state what result would change your recommendation before testing.
Change one thing at a time to identify causes, or report the combined effect of several changes.

From `client/`, save a baseline on the current game before changing the rules.

```sh
pnpm eval:goals --out eval-results/before
# After changing the rules
pnpm eval:goals --compare eval-results/before --out eval-results/after
```

Add `--quick` to both commands to screen candidates.
The default sample has already been used for tuning.
For independent confirmation, choose four consecutive unused seeds in advance.
Use the first as `--seed N` on both revisions with the full sample.

Each directory contains a Markdown report, JSON results with chart means for paired comparisons, and the client changes relative to the recorded revision in `source.diff`.
Keep generated results local.
The comparison checks the method version and sample settings.
Its approximate 95% intervals cover the **change in mean ruler Light** for each roster.
Runs on the same chart share its strengths and weaknesses, so the comparison resamples whole paired charts 1,000 times with replacement.
The distance is a point estimate.
Treat small differences as uncertain until repeated on fresh charts.

### What the script measures

- **Matched starts.**
  Master seeds `145041` and `145042` each supply 120 charts with five game seeds per chart.
  Each strategy plays the same 1,200 starts per roster.
  Match chart and game seeds, arrival seeds at common nodes and the separate stream for breaking ties.
  Different choices can still lead to different encounters and draws.
  Each first run starts from zero lifetime encounters on the fixed opening map.
  Reaching IV means clearing three maps.
  Light ratios divide means, and paired wins require strictly more Light on the same start.
- **Relational play.**
  Both strategies avoid losing the last planet when possible and value remaining Health plus 48 per lit planet, tripling the value of preservation on VII.
  The ruler player adds immediate Light.
  The attacker only uses Damage and adds the Other's total missing Health.
  The immediate control maximizes Light among surviving replies.
- **Routes and training.**
  Seek nearby houses through III, then favor paths with the most relational encounters.
  The rush control takes the shortest path from IV.
  Planned training favors maximum Health, then Healing, then Damage, accounting for costs, remaining Health and aspects.
  Compare it with favoring Healing or Damage, taking a random legal exchange then a random legal selection, and always leaving.
  Gains are the percentage increase in mean ruler Light over each control.
- **Crossings.**
  Prioritize dark planets and large wounds, buying a full 24 Health except when reviving.
  Release Healing then Damage to fund a purchase if needed.
  Release all at VII in every strategy.
  The no-recovery control skips purchases and early releases.
  Separately, cover all still-unaffordable useful restores after ordinary purchases for both strategies at I and II without changing Light.
  Divide the reduction in the ruler's lead in reaching IV by the original lead.
  Crossing III is too late to affect arrival on IV.
- **Learning.**
  Seeds `151401` and `151402` each supply 300 new Princes.
  Everyone attacks on run one.
  On the next two seeds, compare switching to ruler play with continuing to attack.
  Carry each path's unlocks forward and reset wounds and gains between attempts.
  Count a success when either later attempt beats the first in both maps cleared and final Light on that same attempt.
  Include first-run completions in the denominator.
- **Sample options.**
  A quick run uses ten charts per seed for each study, keeping five games per chart and the same learning test.
  A custom seed uses N and N+1 for matched starts and N+2 and N+3 for learning.

## Reviewing a change

Report all four objectives, the sample size in charts and starts, and any trade-offs.
Review these additional indicators separately from the distance.

| Check | Working expectation |
| --- | --- |
| Full-chart completion | Ruler roughly 15–25%, attack below 5%, ruler without training below 2% |
| New Prince | Fewer than 5% of ruler runs end before Crossing I |
| Recovery | Aim for at least 50% more mean ruler Light with recovery, reporting both rosters |
| Later encounters | Inspect Light and net Health lost per encounter, including the fatal encounter, with counts by map |
| Strategy and routing | Compare immediate play, alternative training priorities and rushing with the reference, including median and 90th percentile Light |

For example, the v1 reference player earned 56% more Light with paid recovery on full charts and only 27% more on first runs.
Rushing from IV raised full-chart completion from 16% to 71% while reducing mean Light from 2,920 to 1,377.
Both trade-offs matter even though neither enters the distance directly.

Map averages reflect who survived to get there.
Show a position where the preferred strategy changes and explain what made an extra encounter or an exchange worthwhile.

**Playtest with a newcomer for three runs on one Prince without prescribing a strategy.**
Listen for what they think earns Light, what they hope to afford at the next Crossing, and what they would change after a loss.
Watch for a deliberate choice of planet, an anticipated loss through propagation and a decision to stay or leave.
The simulations supply the change of strategy.
Only players can show whether they discover it.

### Investigating a decision

Use [`pnpm eval:balance`](../client/README.md#balance-evaluation) for custom batches and individual replays.
It uses its own [strategies](../client/src/eval/policies.ts), Crossing decisions and strategy-specific tie breaks.
Keep those results separate from the standard comparison.

- **Isolate the choice.**
  To test two-turn planning, hold routing, house decisions and the amount of Health at risk fixed.
  To value an upgrade, branch from the same reachable position into accepting it, declining it and paying the cost without the gain.
  Compare matched continuations on fresh seeds and check how timing and recipient affect the result.
- **Check the simulation.**
  Use the game resolvers for play and forecasts, giving strategies only information available to a player.
  Forecasts should leave live state and random draws untouched.
  Replay a small sample and check that earnings plus releases minus house fees and restores match final Light.
- **Explain losses.**
  Use actual Health changes after propagation and report planet losses per 100 encounter entries, counting repeat losses after revival.
  Check for run failure after applying unlocks, since a new planet can rescue a chart.
- **Test adaptation separately.**
  Compare several fixed strategies first, then report how a strategy adapted to the change performs.
  More trials narrow uncertainty about a strategy but cannot correct its blind spots.

## Method history

- **v1 · December 21, 2026.**
  Combines the [earlier learning and recovery experiments](research/light-and-healing/historical/report.md) with [final Light and chart development](research/light-and-healing/playing-to-the-ruler.md).
  Restores early survival as a separate objective and introduces normalized distance for comparing trade-offs.

Keep this guide as the reference for future changes.
When revising targets, weights, policies or samples, explain the reason here, update the [scoring definitions](../client/src/eval/goals.ts) and [study](../client/src/eval/study.ts) as needed, increment the method version and rerun the same game under both methods.
The [reference strategies](../client/src/eval/reference.ts) and [Crossing decisions](../client/src/eval/play.ts) define how each comparison is played.
