# Balance studies

Use [Evaluating Space Prince](../../evaluation.md) for the current player heuristics, scoring rules and comparisons.

## Does following the ruler pay?

The [December 17–21, 2026 study](playing-to-the-ruler.md) tested the rules merged in [#103](https://github.com/kronosapiens/SpacePrince/pull/103).
On fully unlocked charts with planned training, following the ruler earned 3.04× as much final Light as always attacking.
Choosing a house offer deliberately improved scores, while the benefit of choosing particular planets remained uncertain.
The simulations supplied the strategy, leaving open whether players discover it in three runs.

## Why move recovery to the Crossing?

The [December 13–15 studies](historical/report.md#why-separate-shops-from-stories) found that reliable access to healing mattered more than expanding the menus alone.
A visible shop let players plan what to spend at each exit.
[Rushing there](historical/exit-healing.md#why-rushing-is-still-too-good) won more often than taking detours until [upgrades](historical/growth.md) gave players a reason to visit houses.
In the [exit experiment](historical/report.md#where-the-money-goes), 73% of ruler players cleared map IV with paid healing and 45% without it.
That experiment allowed group healing.
Today [houses train planets](../../mechanics/encounters.md) and [each restore at the Crossing](../../mechanics/mechanics.md#10-health-and-recovery) buys up to 24 Health for one planet.

The [historical notes](historical/README.md) preserve the earlier methods, recommendations and [December 15 replay](historical/replay/README.md).

## Why measure mean final Light?

The [early targets](historical/README.md#targets-for-a-fully-unlocked-chart) emphasized completion and median final Light.
In a [map VII replay](playing-to-the-ruler.md#why-measure-final-light), taking one more encounter cut finishes from 255 to 101 but raised average final Light from 104 to 137.
The main measure became mean unspent Light per start, including losses.
The [December 24 evaluator](https://github.com/kronosapiens/SpacePrince/pull/105) dropped a combined score that required assigning weights to competing goals.
[Paired comparisons](../../evaluation.md#paired-comparisons) show how changing one decision affects the score on the same starts.

## What did the October 2026 simulations test?

- **House prices.**
  The [economy study](https://github.com/kronosapiens/SpacePrince/issues/12) found that reviving a planet was worth more Light when it had more Resolve.
  In the [simulator](https://github.com/kronosapiens/SpacePrince/blob/c2751016c3edc80d23402c14c63272fc648e426c/client/scripts/sim-economy.ts), revival returned a planet at half its ceiling and the greedy player skipped houses.
  Those estimates predate the Crossing.
- **Encounter difficulty.**
  In the [Necessity study](https://github.com/kronosapiens/SpacePrince/pull/18#issuecomment-6457613560), immediate defense finished 99.4% of runs when Necessity struck at map openings.
  Moving it to encounter entry put wounded planets at risk before they could act.
  Today a [missed Fortune roll](../../mechanics/mechanics.md#113-fortune) leaves Health unchanged.
  Git preserves the [study methods](https://github.com/kronosapiens/SpacePrince/blob/f737f7784e5d220fdc26ceba1adfa8d6d224358a/client/src/eval/README.md), though the temporary scripts are gone.
