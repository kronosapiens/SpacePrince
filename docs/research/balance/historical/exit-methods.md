# How the exit experiments were run

> These December 15, 2026 comparisons used placeholder stories before the [twelve training menus](../../../mechanics/encounters.md#2-the-twelve-houses) were in play.

The [findings](exit-healing.md) describe the proposed playtest.
All experiments used isolated copies of the client at `d8e3f1f`.
No game rules were changed in the working client.

## Samples

- The search covered 288 comparisons including repeated controls, different routes and a follow-up batch called `proxy`.
  The first six batches used seeds 100101–100106, with 48–80 charts and five game seeds per chart.
  The follow-up reused seed 100111 to compare story options, recovery timing and prices.
- The main comparisons used seeds 100111 and 100112, each with 240 charts and five starts per chart.
  The same chart and game seeds were used for all strategies and settings within a sample.
  Combined results pool the two samples.
  Some variants ran only on one sample.
  The rising prices and conditions for useful detours were selected with access to the first sample.
- The new Prince comparison used three attempts on each of 480 charts from seed 100113.
  Both sequences start with the same aggressive attempt, then carry lifetime encounter counts forward separately.
- The [earlier methods](methods.md#matches-and-measurements) define strategy seeds, the 60 triples per fully unlocked chart, and chart resampling for the paired differences.
  The simulation gives the player a strategy and cannot establish what a human learns.
  Intervals describe sampling uncertainty and do not adjust for testing many settings.

## Rules

Use [batchTrials](https://github.com/kronosapiens/SpacePrince/blob/1df707e962d29801db949f62a50a7526dd003aca/client/src/eval/batch.ts), strategy seed zero and 32 lifetime encounters for a full chart.
Use the [runner's](https://github.com/kronosapiens/SpacePrince/blob/1df707e962d29801db949f62a50a7526dd003aca/client/src/eval/runner.ts) map seeds, unlock order and separate tie streams.
Retain planetary stats, entry rolls, turn counts, the Other's choices and Light scoring.
Each ordinary node keeps its existing first random draw for encounter kind and second for house or opponent.
The entrance is unchanged.

**Houses** uses [#100](https://github.com/kronosapiens/SpacePrince/issues/100), including the 23 in 60 house chance, regular terminal encounters and all nine sellers.
Its purchases appear as spending outside exits.
The first 80 checks of maps cleared and Light matched the previous house runs for seed 950027.

**Exit** uses 12 in 60 for stories, 48 in 60 for relational encounters and the existing map geometry.
The last node replaces the ordinary encounter with a purchase or free passage on maps 1–6 and ends the run on map 7.
The fixed opening of a new Prince keeps its fourth encounter at the last node before shopping, except in the `Replace` comparison.
Full combustion ends the run before shopping.
In the `After encounter` control, every map kept its original terminal encounter in addition to the exit.

The stories are placeholders for the economy test.
I, IV, VII and X retain their exchanges of a stat for recovery from the branch.
II, VI, VIII and XII retain stat gains for tension and the paid way to avoid them.
III, V, IX and XI only offer Leave.
The `barter` control replaces paid skips with free exits and `empty` makes every story a free exit.
In the first sample ruler wins with the usual route were 15.3% with the placeholders, 16.2% with free skips and 16.8% with all stories empty.
Rushing still won 39.2% with all stories empty.
Richer story rewards could change the value of detours.

**Buying Health.**
Use the [house resolver](https://github.com/kronosapiens/SpacePrince/blob/1df707e962d29801db949f62a50a7526dd003aca/client/src/game/narrative.ts) to apply a fixed price without occupant or joy adjustments.
Rank all legal choices by lit planets, remaining Health, then unspent Light.
The fixed prices are 180 for 48 on one planet or 336 for 60 each.
At exit number `m`, `Rising` offers 36 on one for `108 + 24 × (m − 1)` or 60 each for `180 + 48 × (m − 1)`.
Most trials buy before Fortune rolls for the next map.
The arrival balances are conditional on reaching that exit.
The no-healing replay refuses only exit purchases and retains all story choices.
The group-only control removes the 180 Light offer at every exit.

## Routes and replay checks

Use `aggressive` and `light-encounters` with their common [survival policy](https://github.com/kronosapiens/SpacePrince/blob/1df707e962d29801db949f62a50a7526dd003aca/client/src/eval/policies.ts) for houses and routes.
The usual route compares eight forecasts of the next encounter, prioritizing survival, lit planets, remaining Health, Light and then distance.
When comparing immediate outcomes, an open exit preserves the current chart and Light.
The simulator spends only after choosing the exit.

- `Fast` or `rush` restricts candidates to those on a shortest path and breaks ties with the usual forecast.
  `Blind` breaks shortest-path ties randomly.
- `Earn to 336` and `Earn to 672` prioritize forecast Light after survival when at least 65% of total unlocked Health remains and Light is below the named amount.
  Otherwise they rush, including on map 7.
  `Always earn` gives Light that priority throughout.
- `Save` skips recovery with at least 70% Health and every planet lit.
  Health percentages divide current Health summed across all unlocked planets by their combined maximum.
- For individual detours, replay the rushing ruler run once per map.
  At the first choice between arriving immediately and taking a relational encounter directly connected to the exit, take the encounter with the highest forecast Light and then exit if alive.
  The forecast uses independent simulated arrivals.
  Match predecision Light, Health, lit planets, node and forecast, and check identical runs when there is no opportunity.
  Weight opportunities equally, resampling whole charts for intervals.
  A price of −1 indicates death before shopping.
- `Simple` applies that detour on every eligible map before the seventh when holding 180–335 Light.
  `Within reach` also requires the eight-sample forecast to cover the shortfall to 336.
  `Push` also takes a detour when at least 65% healthy and holding at least 336.
  `Push final` takes only the last-map detour at 65% Health or more.

**Finale.**
`Last 3` and `Last 7` replace victory on arrival with an ordinary relational encounter capped at three or seven turns, including Necessity and normal Light earnings.
The terminal node's second random draw supplies its opponent.
The bonus comparison adds a fixed amount or matches the Light earned on map 7 only after winning.
Routes and purchases stay fixed when rescoring.
The last choice measures the score from one more encounter minus the score for leaving immediately.
Each loss forfeits the bonus but retains any Light earned before the loss.

Repeated chart, aspect and relational forecast calculations were cached, and deterministic story forecasts were evaluated once.
An independent rerun without those optimizations matched every recorded field on 255 trials spanning eight settings from seed 100112.

## Selling stats

The sale comparisons reuse the fixed prices and both samples.
Without sales, maps cleared and Light matched the earlier records for all 9,600 starts across both strategies and routes.
The simulator makes the same route and healing decisions as before and sells at exits where it made no purchase.
Proceeds can fund a later visit.
On map 7 it always sells everything eligible.
There is no victory bonus.

Each lit planet can sell one step per visit, trying Healing, Damage and Fortune in that order until the resolver allows a reduction of 12 raw units.
The loss lasts for the run and leaves at least 12 raw units in the stat.
The default price is 96 Light per step.
The variants change one condition at a time except where noted.

- “Wait until map 7” voluntarily skips early sales.
  Add 96 Light per eligible planet on wins to the runs without sales.
  The detour replays use this same rule.
- “Once per planet” leaves a planet ineligible for the rest of the run after a sale.
  “One when short” keeps this limit and voluntarily sells from only the first eligible planet when below 180 Light on maps 1–6.
- “12 times map” pays 12 through 84 Light per step.
  “Gains only” pays 96 and requires the chosen stat to have gained at least 12 raw units since the start.

These choices test whether a simple strategy can substitute stat sales for earning Light.
They do not model a player planning future sales, seeking out stat gains or choosing which stat to sacrifice based on the next encounter.
