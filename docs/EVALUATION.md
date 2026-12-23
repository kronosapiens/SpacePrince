# Evaluating Space Prince

Start with the player decision a balance change should improve.
Measure the game before and after with [`pnpm eval:goals`](#running-the-evaluation) and [watch a newcomer play](#reviewing-a-change).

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

These results use the rules merged in [#103](https://github.com/kronosapiens/SpacePrince/pull/103) at `36b44e3`.
Full charts have all seven planets, and new Princes start with the Moon alone.
For each kind, every strategy plays 1,200 games, five on each of 240 charts.
Learning follows 600 more new Princes over three runs.
Light, Survival and Learning use simple players, who pick routes and house exchanges at random.
Training and mean final Light use the skilled ruler player.

### Full charts

Mean final Light: 2,920 (2,773–3,053)

| Category | Measure | Result (95% CI) | Target |
| --- | --- | ---: | ---: |
| **Light** | Ruler player's Light vs the attacker's | 3.0× (2.8–3.2) | ≥ 3× |
| | Ruler player ends with more Light | 86% (84–88) | ≥ 90% |
| **Survival** | Attackers who reach map IV | 49% (47–53) | ≤ 30% |
| | Ruler players who reach map IV | 65% (62–68) | ≥ 70% |
| | Lead that comes from affording restores | 81% (68–95) | ≥ 50% |
| **Training** | Light gained over no training | 63% (56–69) | ≥ 50% |
| | Light gained over random training | 11% (7–15) | ≥ 10% |

**Distance from targets: 9.7 (8.8–14.2)** · Light 3.2 · Survival 16.5 · Training 0.0

### New Princes

Mean final Light: 1,745 (1,630–1,866)

| Category | Measure | Result (95% CI) | Target |
| --- | --- | ---: | ---: |
| **Light** | Ruler player's Light vs the attacker's | 3.9× (3.6–4.2) | ≥ 3× |
| | Ruler player ends with more Light | 89% (88–91) | ≥ 90% |
| **Survival** | Attackers who reach map IV | 45% (42–48) | ≤ 30% |
| | Ruler players who reach map IV | 58% (55–61) | ≥ 70% |
| | Lead that comes from affording restores | 74% (61–87) | ≥ 50% |
| **Training** | Light gained over no training | 82% (74–90) | ≥ 50% |
| | Light gained over random training | 19% (14–24) | ≥ 10% |
| **Learning** | Improve after switching to the ruler | 62% (58–66) | ≥ 80% |
| | Improve while still attacking | 35% (31–39) | ≤ 40% |

**Distance from targets: 11.3 (10.0–12.6)** · Light 0.6 · Survival 15.6 · Training 0.0 · Learning 16.2

### Reading the results

A target is clearly missed when the whole interval falls on the wrong side of it.
That holds for both rates of reaching map IV, for how often the ruler player ends with more Light on full charts, and for improvement after switching.

Ruler players lead attackers in reaching map IV by 15.8 points on full charts and 13.3 as new Princes.
Covering the restores that either player cannot afford leaves 2.9 and 3.5 points.
The last Survival row is the share of the lead that disappears, so read the three rows together.

## Comparing trade-offs

**Distance from targets** sums up a table in one number, a one-sided, normalized root mean square error (RMSE).
Lower is closer and zero means every target was met.
Use it to notice that something moved, and use the measures to choose between rules.
Compare full charts only with full charts and new Princes only with new Princes, since only new Princes have Learning.

1. Express each target as a minimum.
   For example, at most 30% of attackers reaching IV means at least 70% losing before IV.
2. Divide the amount missed by the target, with a floor of zero and a ceiling of one.
   Against 3×, a ratio of 2.7× misses by 10% and 4× contributes zero error.
   Inspect any unavailable result (`n/a`), since a nonpositive denominator counts as a full miss.
3. Average the squared errors within each category.
4. Average the categories, take the square root and multiply by 100.
   Each category has equal weight, even when it has more measures.

For example, suppose new Princes miss only three targets: 65% of ruler players reach map IV, 75% improve after switching and 45% improve while still attacking.
Bringing those to 70%, 80% and 40%, while ending with more Light slips from 90% to 89%, improves the distance from **4.22 to 0.39**.
That one-point miss is worth discussing alongside the gains.

Squaring emphasizes large misses.
Averaging can hide a regression, and the score gives no credit for gains beyond a target.
For example, a change could improve the ratio by reducing both players' Light or weaken the value of training while it still clears 50%.
Always describe the gains and costs before recommending a change.

## Running the evaluation

Explain what should improve, why and which earlier decisions might change.
Choose the controls and state what result would change your recommendation before testing.
Change one thing at a time to identify causes, or report the combined effect of several changes.

Each run measures the rules in the working tree against the targets.
It plays full charts, or new Princes with `--new-prince`.
To compare two versions, run it from `client/` on each with the same options and read the reports side by side.

```sh
pnpm eval:goals --out eval-results/before
# After changing the rules
pnpm eval:goals --out eval-results/after
```

Both runs play the same charts and seeds.
A result that stays inside the other report's interval may differ only by chance, so repeat small differences on fresh charts.
Add `--quick` to screen candidates on 20 charts instead of 240, which makes the intervals three to five times as wide.
The default sample has already been used for tuning.
For independent confirmation, choose four consecutive unused seeds in advance.
Use the first as `--seed N` on both versions with the full sample.

Each directory contains a Markdown report, JSON results and the client changes relative to the recorded revision in `source.diff`.
Keep generated results local.
Runs on the same chart share its strengths and weaknesses, so the 95% intervals resample whole charts 1,000 times with replacement.

### What the script measures

- **Matched starts.**
  Master seeds `145041` and `145042` each supply 120 charts with five game seeds per chart.
  Each strategy plays the same 1,200 starts.
  Match chart and game seeds, arrival seeds at common nodes and the separate stream for breaking ties.
  Different choices can still lead to different encounters and draws.
  A new Prince starts from zero lifetime encounters on the fixed opening map.
  Reaching IV means clearing three maps.
  The Light ratio divides the two players' means, and ending with more Light means strictly more on the same start.
- **Simple players.**
  Both take a random route and, at each house, a random legal exchange then a random legal selection, drawing the same choice at the same node.
  The ruler player takes the most immediate Light.
  The attacker always uses Damage, leaving the Other missing as much Health as possible.
  Neither considers their own Health.
- **Skilled players.**
  Both avoid losing the last planet when possible and value remaining Health plus 48 per lit planet, tripling the value of preservation on VII.
  The ruler player adds immediate Light.
  The attacker only uses Damage and adds the Other's total missing Health.
  It is reported for contrast and left out of the targets.
  The immediate control maximizes Light among surviving replies.
- **Routes and training.**
  Skilled players seek nearby houses through III, then favor paths with the most relational encounters.
  The rush control takes the shortest path from IV.
  Planned training favors maximum Health, then Healing, then Damage, accounting for costs, remaining Health and aspects.
  Compare it with favoring Healing or Damage, taking a random legal exchange then a random legal selection, and always leaving.
  Gains are the percentage increase in mean ruler Light over each control.
- **Crossings.**
  Every strategy prioritizes dark planets and large wounds, buying a full 24 Health except when reviving.
  It releases Healing then Damage to fund a purchase if needed, and releases all at VII.
  The control without paid restores skips purchases and early releases.
  Separately, cover all still-unaffordable useful restores after ordinary purchases for both simple players at I and II without changing Light.
  Divide the reduction in the ruler player's lead in reaching IV by the original lead.
  Crossing III is too late to affect arrival on IV.
- **Learning.**
  With `--new-prince`, seeds `151401` and `151402` each supply 300 more Princes.
  Everyone plays the simple attacker on run one.
  On the next two seeds, compare switching to the simple ruler player with continuing to attack.
  Carry each path's unlocks forward and reset wounds and gains between attempts.
  Count a success when either later attempt beats the first in both maps cleared and final Light on that same attempt.
  Include first-run completions in the denominator.
- **Sample options.**
  A quick run uses ten charts per seed for each study, keeping five games per chart and the same learning test.
  A custom seed uses N and N+1 for matched starts and N+2 and N+3 for learning.

## Reviewing a change

Say whether you ran full charts, new Princes or both, and report every category, the sample size in charts and starts, and any trade-offs.
Review these additional indicators separately from the distance.

| Check | Working expectation |
| --- | --- |
| Full-chart completion | Skilled ruler player roughly 15–25%, skilled attacker below 5%, no training below 2% |
| New Prince | Fewer than 5% of ruler runs end before Crossing I |
| Recovery | Aim for at least 50% more mean ruler Light from buying restores, on full charts and with new Princes |
| Later encounters | Inspect Light and net Health lost per encounter, including the fatal encounter, with counts by map |
| Strategy and routing | Compare immediate play, alternative training priorities and rushing with the reference, including median and 90th percentile Light |

For example, buying restores earned the skilled ruler player 56% more Light on full charts and only 27% more with new Princes.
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
Keep those results separate from the standard evaluation.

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

- **v1 · December 23, 2026.**
  Combines the [earlier learning and recovery experiments](research/light-and-healing/historical/report.md) with [final Light and chart development](research/light-and-healing/playing-to-the-ruler.md).
  Restores early survival as a separate objective and introduces normalized distance for comparing trade-offs.
  Scores Light, Survival and Learning with simple players.
  A skilled attacker reaches map IV in 77.5% of games with new Princes and 90.5% on full charts by choosing routes and exchanges well and protecting its own Health, which says little about a newcomer.

Keep this guide as the reference for future changes.
When revising targets, weights, policies or samples, explain the reason here, update the [scoring definitions](../client/src/eval/goals.ts) and [study](../client/src/eval/study.ts) as needed, increment the method version and rerun the same game under both methods.
The [reference strategies](../client/src/eval/reference.ts) and [Crossing decisions](../client/src/eval/play.ts) define how each game is played.
