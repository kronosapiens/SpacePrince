# Next experiments for Light and healing

> This December 2026 plan predates the move from healing at houses to [recovery at the Crossing](../../../mechanics/MECHANICS.md#10-health-and-recovery).

Use the [full-chart targets and baseline](README.md#targets-for-a-fully-unlocked-chart) for each comparison.
Start at `d8e3f1f` with the [same 240 charts and five game seeds per chart](README.md#reproducing-the-baseline).
Keep game changes in simulations until we review the results.

## 1. How much does buying healing matter?

The [first-purchase experiment](README.md#what-did-the-first-purchase-buy) let players save Light and buy later.
This time, replay all 1,200 starts under each of four conditions.

| Encounter choices | Normal house choices | Skip paid healing |
| --- | --- | --- |
| Play to the ruler | 197 wins | Measure first |
| Always attack | 52 wins | Measure as a control |

In the [evaluator](https://github.com/kronosapiens/SpacePrince/blob/1df707e962d29801db949f62a50a7526dd003aca/client/src/eval/runner.ts), pass the original trial to `runTrial` with a policy that chooses Leave at Houses III, V, IX and XI in both route forecasts and actual play.
Keep the Light and allow every other use of it, including avoiding damage at Houses II, VI, VIII and XII.
Routes can adapt to the decision to skip healing.
Verify that the normal runs reproduce the baseline and that neither strategy buys healing when instructed to skip it.

Divide the drop in completion rate when playing to the ruler by the normal completion gap between strategies.
The target is at least 50%, or a drop of at least 73 wins here.
Also compare the two strategies' completion gap with and without purchases.
If both lose equally, paid healing helps survival but leaves the advantage of playing to the ruler unexplained.
If the gap persists, repeat with both strategies also declining to spend Light to avoid damage.
This separates the other use of Light from the effects of encounter choices.

## 2. When does the benefit appear?

Play to the ruler twice more per start, allowing paid healing only on maps 1–2 in one run and only on maps 3–7 in the other.
Compare each with buying throughout and skipping throughout.
For each period, report the share of runs reaching a healing house injured, then the share of injured visits where healing is affordable and the share where it is purchased.
Track Health restored, planets returned from zero, maps cleared, completion and Light left.
Compare the chance of beating the first run on both outcomes with the aggressive first run held fixed.

## 3. Which change improves the feedback?

Test one change at a time against the baseline, keeping Necessity at one roll.

| Finding | Next comparison |
| --- | --- |
| Even playing to the ruler often leaves too little Light to heal | Lower single and group prices from 120 and 240 to 96 and 216 Light. |
| Both strategies can usually pay | Raise single and group prices to 144 and 264 Light. |
| Buying healing barely improves survival | Raise single and group healing from 36 and 24 to 48 and 36 Health per planet, keeping prices fixed. |
| Little Health is lost during turns | Test +12 base Damage and −12 base Healing separately on all planets, with a floor of 12. |
| Healing matters mainly late and numeric changes miss the discovery target | Compare two- and three-turn minimums separately with the current turn schedule, keeping early endings intact. |

## 4. Confirm the result and test understanding

Rank candidates by how often switching improves both outcomes, checking every other target alongside it.
If none meet all targets, report the tradeoffs before combining changes.
Repeat the baseline and best candidate on 240 fresh charts × five seeds each, reserving master seed `950013` for confirmation.
Report paired differences and 95% intervals from 3,000 resamples of whole charts, keeping all strategies and seeds together.

Separately, watch new players attempt three runs on one Prince with normal unlocks and no coaching.
After each run, ask what they would do differently and why.
Look for players choosing a lower-damage move to earn Light, planning a purchase and explaining how spending affects survival and the star.
