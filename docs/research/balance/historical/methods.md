# Light and healing study methods

> These December 2026 comparisons measured wins and median Light before [mean final Light per start](../../../evaluation.md) became the main measure.

The [findings](findings.md) interpret these simulations.
The [targets and baseline](README.md#targets-for-a-fully-unlocked-chart) define the outcomes and normal strategies.
All variants used isolated copies of the client at `d8e3f1f`.
No setting in this directory changes the game.

## Samples

| Experiment | Master seed | Sample per setting and strategy |
| --- | --- | ---: |
| Original purchase and strategy comparisons | 50953 and 459720 | 120 charts each × 5 runs |
| Initial search | 50953 | First 32 charts × 5 runs |
| Follow-ups | 459720 for mid and joy | First 64 or 48 charts respectively × 5 runs |
| Follow-ups marked promote | Both original seeds | 240 charts × 5 runs |
| Confirmation | 950013 | 240 fresh charts × 5 runs |
| First three runs | 950014 | 480 fresh charts × 3 runs |
| Simpler group pricing and replication | 950015 | 240 more fresh charts × 5 runs |
| House menus and random placement | 950013 | Reuse the first 240 confirmation charts × 5 runs |
| Menus alone and shuffled central encounters with simpler pricing | 950016 | 240 fresh charts × 5 runs |

The searches reuse subsets of the original sample.
Across the searches and follow-ups there were 448 settings including the baseline, counting explicit defaults and omitted defaults as equivalent.
We selected two configurations and their unchanged-scoring counterparts before reading results for 950013.
The reference was the local playtest at `d8e3f1f`.
We compared placing a healing house between relational encounters with placing it just before the exit.
We tested both placements with and without the Heal bonus.
The simpler price variant (`discount`) emerged from the follow-ups and was checked on 950015 alongside the reference and recommendation.
Compare conditions within each sample.

## Matches and measurements

Use [batchTrials](https://github.com/kronosapiens/SpacePrince/blob/1df707e962d29801db949f62a50a7526dd003aca/client/src/eval/batch.ts) with strategy seed 0 and [runTrial](https://github.com/kronosapiens/SpacePrince/blob/1df707e962d29801db949f62a50a7526dd003aca/client/src/eval/runner.ts) with 32 lifetime encounters.
Match the chart and game seeds across conditions.
Use each original strategy's trial identity for alternative spending policies to keep its tie seed.
Apply the same rules in live decisions and the eight route forecasts, letting choices and paths change.
The search cached charts, aspects and repeated forecasts and evaluated deterministic house forecasts once.
The controls reproduced maps cleared and final Light for all 2,400 earlier baseline runs.
Replaying the first chart in 950013 without caches matched all 90 trial summaries across three settings and six policies.
The original results by ruler report actual Light and net Health lost during turns, excluding entry damage.
Under Mars the two strategies earned about 63 and 64 Light per turn, compared with 6 and 25 under Venus and 15 and 46 under the Moon.

The confirmation runs use zero-based chart and run indices.
A means attack and R means play to the ruler.
A run wins at seven maps cleared.
Take the median Light remaining over all starts, including losses.
For every ordered triple of distinct runs on one chart, compare A on the first seed to the chosen strategy on the next two.
Count once if either attempt beats the first on both maps and remaining Light.
Use all 60 triples per chart.
For the 95% intervals, draw 3,000 samples of whole charts with replacement (NumPy default_rng, seed 95), pairing all runs, settings and policies before taking percentile bounds.

- **No** chooses Leave at III, V, IX and XI, retaining all Light and other options.
  **Early** buys only on maps 1–2 and **Late** only on maps 3–7.
  **None** also forgoes paying to avoid damage at II, VI, VIII and XII.
- In the house results, an injured visit has at least one planet below full Health, including zero.
  Affordability is measured from legal choices before the policy declines any purchases.
  Count both eased tension and revival recovery as purchased Health.
  Results per start include runs that ended before that period.
- In the additional strategy comparisons, Half switches between aggressive and ruler choices using a fixed hash of the run seed, map, node and turn.
  ADamageLight chooses for Light among Damage actions.
  Survive breaks ties in lit planets by remaining Health, then Light.
  NoLight drops that last tiebreak in encounters.
  OnlyHeal restricts the ruler strategy to Heal.
  DamageOrHeal maximizes total absolute change on the Other, counting Heal twice regardless of Light earned.
  All use survival routing and house choices unless spending is explicitly restricted.
- For onboarding, begin at zero lifetime encounters on the fixed opening map with the usual node assignments.
  Play aggressively once, then branch to two more aggressive runs or two ruler runs, carrying each branch's lifetime encounter count forward.
  Each of the 480 charts contributes one sequence per branch.
  The simulated player switches immediately after run 1 without having to discover the strategy.

## Reading the settings

Vary the parameters under study and keep other rules at the playtest baseline.
Run the same settings for forecast and live encounters in the simulator.

| Settings | Interpretation |
| --- | --- |
| damage, healing, hp, luck | Base stat changes on both charts in steps of 12, floored at two steps for Health and one for other stats. |
| odds, min, revive | Add sixtieths to the Other's Damage draw probability, set a floor on scheduled turns while allowing early endings, or multiply the map-opening revival chance. |
| price, amount, group, each | Single price and Health, then group price and Health per planet at III, V, IX and XI, before occupant adjustments. |
| premium, common | Add a group offer independent of joy at this price and amount per planet. |
| open, litJoy, nogroup | Remove the full-Health requirement on group healing, accept any lit joy planet across houses, or remove group healing. |
| distribute | Make the ordinary purchase reach every injured planet. |
| mix | Single offers of 72/24, 120/48, 180/72 and 120/36 in III, V, IX and XI respectively, and 168/36 for the group in XI (Light/Health). |
| stat, reviveOnly | Set the raw stat cost at I, IV, VII and X or keep only the single revival there. |
| extra, team, extraHeal | Add a paid single or group alternative and Leave at I, IV, VII and X (default 36 single or 24 each). |
| skip, hit, raise | Price to skip the trade, tension taken and raw stat gained at II, VI, VIII and XII. |
| pay, reward | Multiply the Light scored under named rulers (round down) or on turns where the player chose Heal. |
| freq, houses | Chance of a house in sixtieths, or a list of equally likely house numbers including repeats. |

## Map placement

Keep [map geometry](https://github.com/kronosapiens/SpacePrince/blob/1df707e962d29801db949f62a50a7526dd003aca/client/src/game/map-gen.ts) and initially roll all non-root nodes normally with the specified house frequency.
List only the central nodes after the root in increasing layer order, including the exit.
To force a relational encounter, keep the existing one or use the node's second random draw for the Other seed.
To place a healing house, select uniformly from III, V, IX and XI with `mulberry32(hashString(seed + "_healing_" + nodeId))`.
Other nodes keep their rolls.
A player can take branches that bypass some central nodes.

| Layout | Change |
| --- | --- |
| start, last, ends | Force a relational encounter at the first central node, the exit or both. |
| mid | Apply ends, then put a healing house at the middle central node when there are at least three, choosing the earlier middle on even counts. |
| gate | Force a relational encounter at the exit and put a healing house at the preceding central node if present. |
| heal, book | Make the exit a healing house, with book also forcing the first central node to be relational (takes priority when it is the only one). |
| mix | When possible, swap the first existing central relational encounter to the front, then the first remaining central healing house to second position. |

The house menu comparisons also test random order after applying `mid`.
With `shuffle` set to `centers`, shuffle the central nodes after the root, including the exit.
With `shuffle` set to `true`, shuffle every non-root node together.
Use graph node order and a descending Fisher–Yates shuffle of the complete node contents with `mulberry32(hashString(seed + "_shuffle"))`.
Both keep the mix of encounters generated on each map.
When testing placement against a control, roll each node independently in the control.
We also measured improvements in maps and score separately within two attempts.
Turn averages use ruler play and exclude entry damage.
