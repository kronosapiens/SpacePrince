# Historical studies of Light, healing and survival

These studies describe the rules, targets and recommendations of December 13–15, 2026.
Source links point to the published client at `1df707e`, before the [local playtest changes](replay/playtest.patch).
See [Playing to the ruler and developing the chart](../playing-to-the-ruler.md) for the December 17–21 results and [Evaluating Space Prince](../../../EVALUATION.md) for the current method.

[Issue #95](https://github.com/kronosapiens/SpacePrince/issues/95) asks how the game can teach a player who starts by attacking to follow each ruler, earn Light and spend enough of it to survive.
The Light left at the end is the score.

The [December 13–15 report](report.md) covers the evidence behind [#101](https://github.com/kronosapiens/SpacePrince/issues/101), including what changed since [#100](https://github.com/kronosapiens/SpacePrince/issues/100).
The [replay instructions](replay/README.md) cover the December 15 route comparisons, including the proposed rules.
The entries below preserve earlier experiments and the recommendations we made at the time.
We keep the methods and conclusions here and generate individual outcomes locally when needed.

## December 15 · Recovery at map exits

The [exit healing experiments](exit-healing.md) compare the house proposal in [#100](https://github.com/kronosapiens/SpacePrince/issues/100) with six predictable chances to buy Health and a separate ending on map 7.
Going straight to the exit was usually very strong.
The clearest reason to stay was being one encounter away from affording a group heal.
The [exit study methods](exit-methods.md) cover the matched detours, victory bonuses and tests with new Princes.

In a [follow-up with stronger Others](growth.md), taking nearby stories through map 5 beat rushing when stories upgraded the player's planets.
Health and Fortune accounted for most of the improvement in survival.
The [twelve story experiments](stories.md) replace uniform upgrades with choices tailored to each house.
Open the [interactive preview](2026-12-15/story-preview.html) locally to compare endings for 36 simulated visits.
The [next experiments](routes.md) revisit Creativity and Labor, reduce the payout for early sales and test when to risk one more encounter.
Once a group heal was affordable, giving up some immediate Light to preserve Health improved both survival and median final Light.

## Research summary · December 14

**The value of buying Health becomes clear by map 4.**
The issue originally aimed to stop aggressive play by map 2.
Changes that killed attackers that early tended to kill players following the ruler too.
We switched to measuring whether one of the next two runs after an aggressive start goes farther **and** finishes with more Light.

The proposed menus let players earn Light more often and find more places to spend it.
The chance of rolling a house falls from 30 in 60 to 23 in 60, but nine houses sell healing instead of four.
That raises the chance that a random node offers paid healing from **16.7% to 28.8%**, before considering routes, injuries or affordability.
On 480 fully unlocked charts, we ran each strategy on the same five game seeds per chart.

| Outcome | Attack | Follow the ruler | Follow the ruler without buying healing |
| --- | ---: | ---: | ---: |
| Clear map 2 | 84.7% | 93.0% | 87.5% |
| Clear map 4 | 36.8% | 65.4% | 31.4% |
| Complete all seven maps | 4.0% | 23.8% | 1.3% |

Ruler play won **5.95×** as often and ended with **4.07×** the median Light (927 versus 228), including losses.
Going without paid healing left other spending and stat trades available, and could change the route taken.
Of all ruler purchases of Health, 15.4% brought the whole chart back to full Health.
The [Labor and Transformation comparison](house-economics.md#what-changed-on-fully-unlocked-charts) explains the offers and alternatives.

**Switching improved both outcomes in 77.8% of sequences**, short of the 80% target, versus 38.9% for continued attacks.
In 96.5% of sequences a ruler run beat the original Light score, but only 80.5% included a run that went farther.
Separately, on 480 new Princes playing through unlocks, switching succeeded 80.2% of the time and continuing to attack succeeded 36.9% of the time.
The simulator supplied the change of strategy.
The open question is whether people discover it in three runs and can explain a purchase they saved for or passed up.

### Why these mechanics

1. [Reduce opening damage and let Light heal from zero](#how-we-got-here).
   The branch at `d8e3f1f` raises base Damage one step, keeps Healing, reduces Necessity to one roll and lets a purchase bring a planet back with the amount bought.
2. [Test access to healing](findings.md).
   Placing healing between encounters and doubling Light earned with Heal met the numerical goals, but changed map generation and the incentive to choose Heal.
3. [Keep independent rolls and ordinary scoring](node-odds.md).
   Changing how often houses appear controlled difficulty, while changing which ones sell healing determined how often players could spend.
4. [Give all twelve houses equal odds](twelve-houses.md#a-menu-to-playtest).
   Individual menus preserved the results of weighting a few houses more heavily and exposed more distinct houses per run.
5. [Refine Labor and Transformation](house-economics.md).
   Adding group healing at these two houses raised successful switches from 76.2% to 77.8% alongside the revised trades.
   Replacing six free exits with tension trades bought little additional separation and made the first house much harsher.

The menu and map changes were simulated only.
See the [original experiment plan](experiments.md) and [methods](methods.md) for the earlier comparisons.

## Targets for a fully unlocked chart

| Measure | Baseline at `d8e3f1f` | Target |
| --- | ---: | ---: |
| Improve both outcomes after switching to the ruler | 68.0% | ≥80% |
| Improve both outcomes while continuing to attack | 34.8% | ≤40% |
| Complete all seven maps while playing to the ruler | 16.4% | 15–25% |
| Complete all seven maps while attacking | 4.3% | ≤5% |
| Completion rate ratio (playing to the ruler / attacking) | 3.79× | ≥3× |
| Share of the completion advantage lost when playing to the ruler without paid healing | 57.9% | ≥50% |
| Median final Light ratio (playing to the ruler / attacking) | 2.80× | ≥3× |

Use fresh runs starting with all seven planets and the same Prince across attempts.
The [baseline commands](#reproducing-the-baseline) compare `aggressive` and `light-encounters` with the same route and house policies.
Average maps cleared and survival through map 2 remain useful for locating where runs diverge.
The earlier 3× target for average maps cleared is retired.

**Discovery.**
Start with an aggressive run and either keep attacking twice or play to the ruler twice.
Count a success if run 2 or run 3 strictly beats run 1 on both maps cleared and Light remaining after spending.
Improvements split across two runs do not count.
Include all starts, even first-run victories.
Using all 60 ordered triples of distinct game seeds per chart, switching succeeded in 9,786 of 14,400 sequences and continuing in 5,012.
These sequences reuse runs from 240 charts and measure the feedback available to a player.
Human playtests establish whether players understand it.

**Survival.**
Among all 1,200 starts per strategy, playing to the ruler won 197 times and attacking won 52.
While still playing to the ruler, skip paid healing and compare the drop in wins with the 145 extra wins over aggressive play.
On this sample, losing at least half the advantage means **124 or fewer wins without paid healing**.
The replay won 113 times without healing.
When both strategies skip healing the gap shrinks by 41.4%, since aggressive play also benefits from buying Health.
Recalculate the threshold for each comparison using its own completion rates.

**Mastery.**
The [star records](https://github.com/kronosapiens/SpacePrince/blob/1df707e962d29801db949f62a50a7526dd003aca/client/src/components/RunStarCard.tsx) the Light left at the end of the run.
Divide the median `summary.light` when playing to the ruler (649.5) by the median when attacking (232), including losses.

## 2026-12-13 · Playtest baseline

Commit `d8e3f1f` on `feat/light-and-healing` reached **1.24×** on maps cleared and **3.79×** on completing the game.
With seven maps available, aggressive play would have to average at most 2.33 maps for a 3× gap even if every Light-seeking run finished.

| Starting with seven planets | Aggressive | Light-seeking |
| --- | ---: | ---: |
| Mean maps cleared | 3.49 | 4.35 |
| Cleared map 2 | 92.5% | 96.8% |
| Cleared map 4 | 44.2% | 62.8% |
| Completed all seven | 4.3% | 16.4% |
| Mean Light earned per run | 596 | 1,359 |
| Mean Health bought on maps 1 and 2 | 15 | 25 |
| Mean Health bought over the run | 63 | 133 |

These are 1,200 matched pairs across 240 charts, with five game seeds per chart.
The 95% interval for the ratio of means was 1.22–1.27, resampling whole charts.
Light-seeking cleared more maps in 45.9% of pairs, tied in 47.8% and cleared fewer in 6.3%.
Longer runs also offer more chances to earn and spend Light.

### What changed

- Relative to `1df707e`, each planet gained one base Damage step (+12) and kept its Healing.
- Each lit planet on both charts rolls Fortune once at relational entry, down from three rolls.
  A miss costs one sixth of max Health.
- At zero Health a planet cannot act, but Light can heal it from zero up to its maximum.
  Map-opening recovery and recovery for a stat still return it at half Health.
- Houses III, V, IX and XI charge 120 Light for up to 36 Health, or 240 for up to 24 per planet with the joy option.
  Houses I, IV, VII and X take three stat steps.
  Houses II, VI, VIII and XII offer a stat step for 36 tension or let the player spend 72 Light to avoid the trade.
  These are the [base terms before occupant adjustments](replay/playtest.patch).

### How we got here

1. **Early damage came mostly from entry.**
   Under three rolls, Light-seeking play on maps 1 and 2 lost about 103 Health to entry per relational encounter and only 2 net during the turns.
   Increasing Damage also made acting planets combust before earning Light.
   Price and healing experiments used the old three rolls and excluded planets at zero from paid healing.
2. **A purchase needs to survive the next opening.**
   Once Light could heal from zero, 304 of 790 planets restored this way dropped back to zero on the next entry with three rolls.
   With one roll, only 6 of 2,098 did.
   These onboarding comparisons used 480 charts from seed 712934, an aggressive first run and then two attempts with unlocks carried forward.
   The counts are for Light-seeking play and include only planets that reached another relational entry.
3. **More generous healing alone had limited effect.**
   Even giving only the Light strategy free healing of up to 180 Health per eligible planet at the usual houses yielded 1.43× at the baseline planetary stats.
   This deliberately unequal comparison used 180 pairs and kept the normal targeting and joy conditions.
4. **Longer encounters increased the gap by shortening both runs.**
   We screened 381 configurations and retested selected ones on fresh charts.
   On seed `459720`, a five-turn minimum alone moved the averages from 3.50 vs 4.32 to 1.91 vs 2.86.
   One combination of five turns, higher Damage and Healing and more expensive house trades reached 1.60 vs 2.72 (1.70×).
   The baseline keeps one turn on map 1, two on map 2 and so on.

### Earlier comparison using maps alone

After an aggressive run, switching beat the previous run on 56.9% of attempts, compared with 40.7% when continuing aggressive play.
Across two further attempts those chances rose to 74.7% and 57.3%.
The repeat-run analysis compares all ordered pairs and triples of distinct game seeds on each fully unlocked chart.
These are simulations of fixed strategies, so whether people actually notice or learn the difference remains open.

### What did the first purchase buy?

We replayed the same cohort and chose Leave at the first house where the strategy actually bought healing.
We kept the Light, allowed later purchases and checked that every step before the decision matched.
In 584 Light-seeking runs the first purchase was on map 1 or 2.
Buying cleared that map when skipping failed in seven cases, and skipping cleared it when buying failed in three.
Buying gained 0.03 maps on average in those runs (95% interval −0.06 to +0.12).
The first-purchase results measure the value of buying now versus saving, conditional on reaching that decision.
Later choices and routes can diverge.

### Follow-up · Buying throughout the run

The purchase controls replayed all 1,200 starts per strategy, allowing routes to adapt.

| Uses of Light allowed | Aggressive wins | Wins playing to the ruler |
| --- | ---: | ---: |
| Healing and avoiding damage | 52 | 197 |
| Healing only | 47 | 144 |
| Avoiding damage only | 28 | 113 |
| Neither | 21 | 68 |

Playing to the ruler won 199 times with healing available only from map 3 onward and 108 times with healing available only on maps 1–2.
Buying early sometimes saved a run, but saving the Light for later worked just as well on average.
The [experiment report](findings.md) compares these patterns with more reliable access to group healing.

### Reproducing the baseline

The playtest commit `d8e3f1f` was local.
To reconstruct its client in a separate checkout, start from the repository root and choose an unused worktree path.

```sh
git worktree add --detach ../SpacePrince-study 1df707e962d29801db949f62a50a7526dd003aca
git -C ../SpacePrince-study apply "$PWD/docs/research/light-and-healing/historical/replay/playtest.patch"
cd ../SpacePrince-study
pnpm --dir client install --frozen-lockfile
```

Run the following from the reconstructed repository root.
Use a new output directory for a later revision.

```sh
cd client
for seed in 50953 459720
do
  pnpm eval:balance --seed "$seed" --charts 120 --runs 5 --starting-encounters 32 \
    --strategies aggressive,light-encounters --strategy-seed 0 \
    --out "eval-results/light-and-healing/d8e3f1f-$seed"
done
```

Pool the two `runs.jsonl` files and group by `trial.chartSeed`, `trial.gameSeed` and `trial.strategy`.
Use `summary.mapsCompleted`, `summary.light` and `summary.endReason === "completion"` for the [targets](#targets-for-a-fully-unlocked-chart).
For the historical maps ratio, divide mean maps cleared for `light-encounters` by the mean for `aggressive`, including zero-map runs.
Both use the same survival policy for routes and houses.
Aggressive always deals Damage to maximize the Other's resulting tension, while Light-seeking maximizes immediate Light in each exchange.
The evaluator's separate `light` policy also changes house and route choices.

The command reproduces the baseline outcome comparison.
The extra purchase metrics and alternative settings came from temporary replays using the [game evaluator](https://github.com/kronosapiens/SpacePrince/blob/1df707e962d29801db949f62a50a7526dd003aca/client/src/eval/README.md).
Count both tension eased and revival recovery at Houses III, V, IX and XI when measuring Health bought.
For the first-purchase comparison, substitute Leave only for the live purchase after the normal policy has chosen, keeping forecasts and tie draws intact.
The full-chart and first-purchase confirmation intervals use 3,000 bootstrap samples of charts with their game seeds kept together.
Planetary changes in the tables are relative to `d8e3f1f`, in steps of 12 raw stat points.
