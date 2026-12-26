# Evaluating Space Prince

> A successful relational encounter is one in which you generate Light while preserving your ability to generate more Light in the future.

The [Light left at the end of a journey](intent.md#premise) becomes a star, whether the Prince finishes or every planet goes dark.
**Mean final Light per start, including losses, measures how well a strategy performs.**
To judge balance, compare how much more Light one strategy earns than another, how often it does so and how many maps each completes.
The scale of Light can change as the game develops.

## What players should learn

- **Read the ruler.**
  Recognizing what scores should help a player earn more Light than always dealing Damage.
- **Protect the chart.**
  Giving up some immediate Light can keep a planet lit and preserve future opportunities to score.
- **Spend to keep earning.**
  A restore should sometimes earn back its cost, depending on the state of the chart and the opportunities left in the run.
- **Develop the chart.**
  Training should help a chart keep up as the Other grows stronger, but a wounded Prince may need the Health more.
- **Choose risks.**
  A wounded Prince has a reason to hurry to the Crossing, and a healthy one has a reason to stay.

Poor turn choices should put a run at risk early.
Avoiding encounters can preserve Health now while leaving a Prince unprepared for later maps.
Look at where survival begins to diverge across strategies without prescribing a map on which a player should lose.

## Player heuristics

On each start, play all 48 combinations of four encounter strategies, two recovery rules, three house strategies and two routes.
This lets us see, for example, whether the value of training depends on access to recovery at the Crossing.
We do not know how common these combinations are among players.

### Encounters

Each [encounter strategy](../client/src/eval/reference.ts) chooses a lit planet and either Damage or Healing.
Use the second priority only when replies tie on the first.
Choose uniformly among replies still tied after both priorities.

| Strategy | First priority | Second priority |
| --- | --- | --- |
| Aggressive | Prefer Damage over Healing | Leave the Other missing the most total Health after propagation |
| Greedy | Earn the most Light this turn | Minimize net Health lost |
| Cautious | Lose the fewest of your planets this turn | Earn the most Light this turn |
| Defensive | Minimize net Health lost | Earn the most Light this turn |

Net Health lost is the total Damage taken minus Healing received across the Prince's chart this turn, including propagation.
Count only actual changes in Health.
For example, losing a planet with 12 Health can cost less total Health than keeping every planet lit.
Greedy and Defensive rank Light and Health in opposite orders, while Cautious protects the number of planets available to respond.
Each strategy evaluates the announced move with the [game's turn resolver](../client/src/game/turn.ts) without looking ahead to the next move.

### Recovery

| Rule | Crossings I–VI |
| --- | --- |
| Save | Buy no restores. |
| Restore | Buy as many full restores as possible, each time choosing the planet missing the most Health. |

Restore stops when the Prince cannot afford another purchase or no planet is missing at least 24 Health.
Break ties in unlock order.
Both rules keep all upgrades until Crossing VII, then release them all for Light.

The [evaluator](../client/src/eval/play.ts) records a “revival” for each planet that goes from [zero Health to positive Health](mechanics/mechanics.md#10-health-and-recovery) during a house exchange.

### Houses

Evaluate each legal response and choice of planets with the resolver for the rules under study.
First avoid ending the run if any choice keeps it going.
Then use the following priorities in order.

| Strategy | First priority | Second priority |
| --- | --- | --- |
| Develop | Maximize net stat gains | Maximize total remaining Health |
| Preserve | Maximize total remaining Health | Maximize net stat gains |

**Adapt** uses Develop when the chart is above half Health on arrival and Preserve otherwise.
Compare total current Health with half of total Constitution across all unlocked planets, including dark ones.

Count each point of Constitution (maximum Health), Damage, Healing and Fortune equally, subtracting any sacrifices.
For example, giving up 12 Damage for 24 Constitution counts as a gain of 12.
If choices still tie after both priorities, keep the most Light, then choose uniformly among the tied combinations of response and targets.
All three strategies can pay house fees, even when using Save at the Crossing.

### Route

| Rule | On each map |
| --- | --- |
| Rush | Take a shortest legal path to the Crossing. |
| Explore | Take a longest legal path to the Crossing. |

Count the encounters before the Crossing, treating houses and relational encounters alike.
Choose uniformly among complete paths tied for the preferred length, regardless of encounter type or the Prince's Health.
If the map allows a direct move to the Crossing, Rush takes it.

## Scoring rules

The evaluator uses the game's [ruler rules](../client/src/game/score.ts) and records the final Light balance.

**Final Light = encounter earnings + releases − house fees − restores.**

All strategies release any remaining gains for Light at Crossing VII, including gains on dark planets.
That payout already counts toward final Light.
The number of maps completed describes progress and carries no extra points.

For each relational turn, subtract the Health restored from the Damage dealt across the Other's chart, after Health limits and aspect inversions.
A positive difference is net Damage and a negative difference is net Healing.
Only the magnitude in the ruler's favored direction earns Light.
A turn cannot cost Light.

- Mars rewards net Damage and Venus rewards net Healing.
- Jupiter rewards the direction matching the Other's announced action and Mercury rewards the opposite direction.
- The Moon and Sun reward either direction when the acting planet has the least or most Health respectively among the Prince's lit, fielded planets before the turn.
  Ties qualify.
- Saturn ignores the net change and pays maximum Health for each of the Other's planets that goes dark.

See the [scoring reference](mechanics/mechanics.md#12-scoring-light) for a worked example.

## Reading the report

Every start counts, including a run ending with zero Light.
The overview shows mean final Light for all 48 combinations, with the mean number of maps completed in parentheses.
A run that goes dark on map III has completed two.

### Paired comparisons

Each [paired comparison](../client/src/eval/goals.ts) changes one decision rule over a whole run, holding the other three fixed.
Compare Explore with Rush, Restore with Save, each pair of house strategies and each pair of encounter strategies.
To see whether responding to the chart's condition pays off, compare Adapt with both Develop and Preserve.
Explore versus Rush shows what happens at the two extremes of route length.
It cannot tell us when a wounded Prince should cut a particular map short.

| Measure | Calculation |
| --- | --- |
| Mean Light | Total final Light divided by starts. |
| Mean A / mean B | Divide the two means, with `n/a` if B's mean is zero. |
| A outscores B | Share of all matched starts where A ends with strictly more Light than B. |
| Tied | Share of all matched starts where both end with equal Light. |
| Mean A − B | Subtract B's Light from A's on each matched start, then average the differences. |

Suppose A earns 12, 48 and 84 Light on three starts while B earns 36, 48 and 12 on the same starts.
A averages 48 Light to B's 32, a ratio of 1.5×, yet each player outscores the other once and they tie once.
When a ratio grows, check both means to see which player gained or lost Light.
A change that doubles everyone's Light leaves relative performance unchanged.

### Maps completed and Light breakdown

The maps completed table shows the share of all starts that completed each number of maps, from 0 through 7.
Each run counts once.
A Prince who goes dark on map VII counts under 6, and one who finishes the run counts under 7.

The Light table breaks down final Light into mean encounter earnings, releases, house fees and restore costs per start.
A run that buys no restores contributes zero to the mean restore cost.
For example, when Develop earns more than Preserve, check how much of the difference came from encounters and how much came from releasing upgrades at Crossing VII.

## Running the evaluation

**Use full charts for routine balance work.**
All seven planets start unlocked and the game seed determines the opening map.
Keep early losses in these results so we can see where strategies begin to diverge.
From `client/`, run the same sample before and after a change.

```sh
pnpm eval:goals --out eval-results/before
# Change the game rules.
pnpm eval:goals --out eval-results/after
pnpm eval:compare eval-results/before eval-results/after
```

To compare the current houses with the [draft](../client/src/data/house-drafts/index.ts) in the same checkout, use `--draft-houses` for the second run.
Both runs use the same strategies and the same sample.

```sh
pnpm eval:goals --out eval-results/live
pnpm eval:goals --draft-houses --out eval-results/draft
pnpm eval:compare eval-results/live eval-results/draft
```

- **Sample** — Each combination plays five games on each of 240 charts, 120 each from seeds `20261224` and `20261225`.
  That gives 1,200 matched starts and 57,600 runs per version.
  Use `--quick` for ten charts per seed (100 matched starts) when screening a change.
- **Confirming a change** — Before accepting a change, repeat both runs on an unused pair of consecutive seeds, chosen in advance.
  Pass `--seed N` to both runs for N and N+1.
  All 48 combinations share the same starts, so an unlucky baseline can shift every mean in the same direction.
- **First runs** — Once full-game balance settles, use `--new-prince` to study the opening separately.
  Each game starts with the Moon on the fixed opening map.
  Unlocks apply during that run and reset for the next start.

A matched start uses the same chart, game seed and starting roster.
Strategies share arrival seeds at common nodes.
Route and house draws are independent of turn tie-breaks, so taking more turns cannot shift the next route or house draw.
Different legal choices and unlocks can still lead to different outcomes.

Each directory holds a Markdown report, `report.json` with per-start results in chart and game order, and the client changes from the recorded revision in `source.diff`.
Keep these files local.
`eval:compare` reads the two saved reports without replaying the game.
It checks that both runs used the same method, starting roster, seeds and sample sizes.
The relative comparisons show how the ratios, outscoring rates and ties changed for routes, houses, recovery and encounters.
Each change in a ratio has a 95% interval, or `n/a` if a mean it divides by is or could be zero.
With 168 ratios, expect a few intervals to exclude zero by chance, and look for the same change across related rows.
The last table compares each combination with itself on the same starts, using the new rules as A and the old rules as B.
It also shows the mean number of maps completed before and after the change.

The 95% intervals come from resampling whole charts with replacement 1,000 times, keeping all five matched games together.
They describe variation across sampled charts under these heuristics.
They cannot tell us how well the heuristics represent players.

## Inspecting and adjusting the method

| To change | Start here |
| --- | --- |
| What earns Light in the game | [RULER_RULES](../client/src/game/score.ts) |
| Turn and house decisions | [player rules](../client/src/eval/reference.ts) and the [shared policies](../client/src/eval/policies.ts) |
| Shortest and longest paths | [routeChoices](../client/src/eval/routes.ts) |
| Restore and release decisions | [playCrossing](../client/src/eval/play.ts), shared with diagnostic batches |
| Starting conditions, sample and recorded outcomes | [study.ts](../client/src/eval/study.ts) |
| Report measures and method version | [goals.ts](../client/src/eval/goals.ts) |
| Report layout | [goals-report.ts](../client/src/eval/goals-report.ts) |

This is **method v10**.
When changing how the evaluation plays or measures a run, update this guide, increment `METHOD` and rerun the baseline with the revised method.
Keep the method fixed when comparing game rules.

Use [diagnostic batches and replays](../client/README.md#diagnostic-batches-and-replays) to examine individual games.
Those batches have their own strategies and random streams.
To study discovery, watch a newcomer play three runs on one Prince without prescribing a strategy.
Listen for what they think earns Light and what they change after a loss.
