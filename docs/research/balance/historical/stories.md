# What makes a story worth a detour?

> The December 15, 2026 preview uses preselected planets for each draft offer.
> Players now [choose which planets to train](../../../mechanics/encounters.md#1-choosing-an-exchange).

Open the [twelve houses](2026-12-15/story-preview.html) in a browser and try Livelihood with a healthy chart and again with low Health.
Each house has three independent visits drawn from 155 runs with Gemini rising.
The first has all options available, the second has low Health, and the third was selected for contrasting endings.
The scenes use the [existing openings](https://github.com/kronosapiens/SpacePrince/tree/1df707e962d29801db949f62a50a7526dd003aca/client/src/data/narrative) and draft responses.
Targets are fixed in each replay.
The preview illustrates particular outcomes, including unusually large differences.

## What changed when we replayed a choice?

On fresh charts, 13,809 visits offered at least two legal responses.
In 1,574 of them (11.4%), changing the response changed whether the Prince finished the game.
The simulator kept the game seed and the strategy for later decisions, so later routes and purchases could change.
These are comparisons within a visit, conditional on reaching it.

- **Livelihood** offers a share of a poor catch.
  Sharing with the sailmaker's family instead of keeping it earned an average of 47 more final Light across 573 visits at or above 65% chart Health.
  It cost 41 Light across 616 visits below that mark.
  The direction held in the earlier sample.
  The cutoff belongs to the analysis and the simulated player.
  The offer itself has no Health threshold.
- **Relationships** gives a guide the last word or takes up the argument again.
  Arguing earned 69 more Light on average but reduced wins from 30.0% to 27.9% across 1,208 visits.
  The choice depends on whether the player is trying to finish or set a high score.
- **Friendship** asks how many bowls of stew to request.
  With seven lit planets the shared meal adds 84 Health.
  With two it adds 24, less than the 36 and extra Fortune available to one planet.
  The player can see the trade directly.
- **Pilgrimage** has weaker evidence.
  Below 65% chart Health the larger paid upgrade added 3.2 percentage points to wins in the revised tuning sample and just 0.4 on fresh charts.
  On fresh charts it cost 45 final Light on average in those positions.
- **The Hidden** rewards bringing everyone to a silent supper.
  When Saturn was at full Health, the group offer earned 181 more Light on average than staying briefly.
  It was available on 179 of 1,201 visits.

## Offers in the preview

One planet receives each offer unless the table says “each”, which affects every lit planet.
Health increases both maximum and current Health before tension reduces the current amount.
Healing is the stat used when acting on the Other.
The table shows base amounts in displayed units.
Planets in the house can adjust a Light cost by 24 or, if free, tension by 12.
The last column requires its named planet at full Health.

| House | A | B | Third response |
| --- | --- | --- | --- |
| I Self | +48 Health | +24 Health, +12 Fortune | Mercury gives +12 Health each |
| II Livelihood | +36 Health, +12 Damage | Each gains 12 Healing and 6 Fortune, takes 12 tension | |
| III Communication | +36 Healing, +24 Health | Spend 48 Light for +24 Damage and +6 Fortune each | Moon gives +12 Healing and +6 Fortune each |
| IV Home | +24 Health, +36 Healing | +60 Health, −12 Healing | |
| V Creativity | +48 Damage, +6 Fortune | +48 Healing, +6 Fortune | Venus gives +12 Damage and +12 Healing each |
| VI Labor | +24 Health, +24 Damage | +36 Health, +60 Damage, +12 Fortune, 48 tension | Mars gives +12 Health, +24 Damage and 12 tension each |
| VII Relationships | +36 Health, +12 Fortune, −12 Damage | Each gains 12 Damage, Healing and Health, takes 12 tension | |
| VIII Transformation | +6 Fortune each | +48 Health, +18 Fortune, +48 Damage, 48 tension | |
| IX Pilgrimage | +12 Health, +12 Fortune | Spend 120 Light for +60 Health and +18 Fortune | Sun gives +12 Fortune and 12 tension each |
| X Achievement | +24 Healing, +12 Fortune | +48 Damage, +48 Health, −6 Fortune | |
| XI Friendship | +36 Health, +12 Fortune | +12 Health each | Jupiter allows spending 72 Light for +12 Health and +12 Healing each |
| XII The Hidden | +24 Healing, +6 Fortune | +72 Health, +12 Fortune, 60 tension | Saturn gives +12 Health, +6 Fortune and 12 tension each |

## Does building still matter?

The comparison used 480 fresh fully unlocked charts and five starts per strategy on each.
Median Light includes losses.
The player saved stat sales until map seven except in the early sale comparison.

| Strategy | Ruler wins | Attack wins | Ruler median Light | Attack median Light |
| --- | ---: | ---: | ---: | ---: |
| Visit stories but receive nothing | 10.8% | 1.0% | 554 | 195 |
| Two free steps in every stat on one planet | 24.3% | 3.8% | 1,139 | 299 |
| Twelve menus, seek nearby stories through map 5 | 22.5% | 4.0% | 1,006 | 278 |
| Same menus, rush | 17.1% | 2.8% | 752 | 224 |
| Same menus, usual route | 7.8% | 1.5% | 992 | 291 |
| Same menus, sell whenever skipping healing | 25.5% | 7.9% | 1,333 | 526 |

Seeking stories raised ruler wins 5.3 points over rushing (95% interval +3.9 to +6.8).
Choosing randomly among responses preserving the most lit planets still won 20.8%.
This leaves room for stronger distinctions, particularly at Labor and Transformation.
Longer routes and early sales remain the two largest risks.

With the twelve menus, ruler play won 5.56 times as often and earned 3.62 times the median final Light of attacking.
Skipping paid healing dropped ruler wins to 2.3%.
Switching after an aggressive start improved both maps cleared and Light within two tries in 79.0% of sequences, below the [80% target](README.md#targets-for-a-fully-unlocked-chart).
Repeating attacks did so in 37.0%.
In a separate simulation of 480 new Princes carrying unlocks across three runs, the corresponding rates were 76.0% and 32.7%.

## How to read the experiment

The simulation kept the [stronger Others, random maps, exit healing and sales](growth.md).
There are two offers per house and seven conditional third offers.
Each visit includes a free option that cannot cost a planet its last Health.
There are no additional random rolls or deferred effects.

The main policy first preserves lit planets, then reserves enough Light for the best healing purchase already affordable before map seven.
At 65% Health or higher it then prefers an offer for everyone.
It breaks remaining ties by current Health, unspent Light and a seeded draw.
This policy tests a way to play and cannot establish whether a person would learn it.
“Health” just protects lit planets, then maximizes current Health and remaining Light.
“First” and “Second” favor the corresponding response after protecting lit planets.

After exploratory tests on seeds 102001–102003, the first and revised menus used 102011 and 102012, with 240 charts each.
We halved the cost at Communication, added 12 Health at Labor, changed the group offer at Relationships, and added 12 Health and Damage to the inheritance at Transformation.
The fresh comparison used seed 102013 and the new Prince comparison used 102014.
At each visit we compared the adjusted cost, win and final Light for each legal response.
The paired comparisons resample whole charts 5,000 times for intervals.
They are exploratory and do not adjust for the number of comparisons.
