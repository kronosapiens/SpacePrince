# Playing to the ruler and developing the chart

December 17–21, 2026 · [Earlier research](historical/report.md) · [Proposal #101](https://github.com/kronosapiens/SpacePrince/issues/101) · [Playable changes in #103](https://github.com/kronosapiens/SpacePrince/pull/103)

This study used six temporary strategies predating the [current evaluator’s 32 combinations](../../EVALUATION.md#player-heuristics).

> A successful relational encounter is one in which you generate Light while preserving your ability to generate more Light in the future.

**On fully unlocked charts, playing to the ruler earned 3.04× as much final Light as always attacking.**
Training helped even at random.
Choosing the house offer deliberately improved scores further, while the benefit of choosing particular planets remains uncertain.

## Why measure final Light?

In an early experiment, we replayed 255 arrivals on map VII with a choice between zero and one relational encounter.
Avoiding it let all 255 finish.
Taking it cut finishes to 101 but raised mean final Light from 104 to 137, including losses.
Optimizing for wins would reward players for passing up that opportunity.

We switched to **mean unspent Light per start** and checked every score against encounter earnings plus releases, less house fees and restores.

## Results with the merged rules

| Relational play | House training | Full chart | First run |
| --- | --- | ---: | ---: |
| Follow the ruler | Planned | 2,920 | 1,745 |
| Always use Damage | Planned | 961 | 353 |
| Follow the ruler | Random legal offer and planets | 2,636 | 1,466 |
| Follow the ruler | Always leave | 1,794 | 958 |

With planned training, ruler play beat attacking on 94% of matched full-chart starts and 92% of first runs.
On full charts the ruler player earned 4,413 Light from encounters and spent 1,520 on restores per start.
Releasing upgrades at the last Crossing contributed just 39 Light per start.

Two further comparisons randomized one part of training at a time, preserving eligibility and risk limits.
On full charts, randomizing the offer cost 252 Light on average (approximate 95% interval 180 to 324).
Randomizing the planets cost an estimated 69 Light, with an interval spanning zero (−11 to 149).

## How we compared strategies

We used the [client evaluator](https://github.com/kronosapiens/SpacePrince/blob/36b44e3e459da6ac9e2594d28a9a8535f6764c2c/client/src/eval/runner.ts) with the rules merged in [`36b44e3`](https://github.com/kronosapiens/SpacePrince/commit/36b44e3e459da6ac9e2594d28a9a8535f6764c2c) and temporary simulation strategies.
[Master seeds](https://github.com/kronosapiens/SpacePrince/blob/36b44e3e459da6ac9e2594d28a9a8535f6764c2c/client/src/eval/batch.ts) `145041` and `145042` supplied 120 charts each and five games per chart.
Each of six strategies played the same 1,200 starts twice, once fully unlocked and once starting with the Moon alone, for 14,400 runs.
We matched encounter arrival seeds at shared nodes and estimated uncertainty from paired differences averaged within each chart.

- Both players avoided losing the last planet when possible and valued remaining Health plus 48 per lit planet, tripling that weight on VII.
  Ruler play added immediate Light to that value.
  The attacker considered only Damage and added the Other’s total missing Health instead.
- Both sought nearby houses through III, then favored routes with the most relational encounters.
  Planned training favored maximum Health, then Healing, then Damage, accounting for prices and the Health left after payment.
- Both prioritized reviving dark planets and bought as many useful 24-point restores as they could afford.
  They released upgrades early only to fund a restore and released everything on VII.

## Findings from earlier versions

- With both charts full and no Necessity roll, 39% of map I encounters offered no scoring move.
  Starting the Other at half Health reduced that to 4%.
  Starting the player at half Health as well left no surviving reply on 16% of map I turns.
- In matched seven-turn encounters, adding maximum Health and Healing to the Other alongside Damage raised mean Light from 138 to 374.
  The Other could absorb more Damage and Healing, and the player survived to act more often.
- In House VII, letting one partner pay both Health costs made training possible on 96% of first-map visits, up from 80% when both had to pay.
- When finishing hits stopped spreading, adding 12 Damage reduced immediate Light on 23% of 42,494 replayed attacks.
  Full propagation eliminated that penalty in the sample.
  Subtracting Healing from Damage or vice versa could still penalize upgrades.
- In 1,680 full-chart starts, buying restores and releasing upgrades to fund them averaged 2,704 Light against 1,631 when skipping both.
  Raising the first restore price from 48 to 60 narrowed that advantage from 66% to 53%.

## What to watch in playtesting

The simulations assumed players already knew how to follow the ruler.
Do people discover that advantage by their second or third run?
Ask what they hope to afford at the next Crossing and why they chose a particular planet to train.
Watch whether they anticipate a single hit taking out several planets in the same sign.
