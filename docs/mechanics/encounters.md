# Space Prince — House Encounters

A house is a chance to train the planets of the Prince’s chart.
The [house](houses.md) fixes the offers and the [sign](../writing/scenes.md#the-sign) supplies the story.
Live runs and the gallery use the same [offers](../../client/src/data/house-offers.ts), [resolver](../../client/src/game/narrative.ts) and [screen](../presentation/screens.md#32-narrative-layout-asymmetric).

## 1. Choosing an exchange

Choose one response and then select the indicated planet or pair of planets in order.
The screen shows who pays and who gains.
Every house also offers **Leave**, which needs no planets and changes nothing on the chart.
**Continue** commits the decision.

Houses can cost Health, Light or Damage.
They generate no Light.
Raising max Health adds empty capacity.
At [The Crossing](mechanics.md#10-health-and-recovery) the player can spend Light to fill it or release gains for Light.

## 2. The twelve houses

These are the base prices before Fortune and dignity.
Each option affects one planet unless it names two.

| House | First response | Second response | Third response |
| --- | --- | --- | --- |
| I · Self | 12 Health for +12 max Health | 12 Health for +12 Healing | 12 Health for +12 Damage |
| II · Livelihood | 12 Health for +12 max Health | 12 Health and 36 Light for +24 max Health | |
| III · Communication | Teacher pays 12 Health to give the student +12 Healing | Teacher pays 12 Health to give the student +12 Damage | |
| IV · Home | 24 Health for +24 max Health | Two planets each pay 12 Health for +12 max Health each | |
| V · Creativity | 24 Health for +12 max Health and +12 Healing | 24 Health for +12 max Health and +12 Damage | 24 Health for +12 Healing and +12 Damage |
| VI · Labor | 12 Health for +12 Damage | 24 Health for +12 Damage and +12 max Health | 36 Health for +24 Damage and +12 max Health |
| VII · Relationships | First pays 24 Health and gains 12 Healing, second gains 12 Damage | Same gains, both pay 12 Health | |
| VIII · Transformation | 12 Health and 12 Damage for +24 max Health | First pays 12 Health for +24 max Health, a dark planet gives up 12 Damage | |
| IX · Pilgrimage | 12 Health for +12 to the lowest stat | 24 Health for +24 to the lowest stat | |
| X · Achievement | 12 Health for +12 max Health | 12 Health for +12 Healing | 12 Health for +12 Damage |
| XI · Friendship | Free +12 max Health | Free +12 Healing | Free +12 Damage |
| XII · The Hidden | Give up all current Health for +24 max Health | Spend 36 Light for +24 max Health on a dark planet | |

## 3. How an option resolves

The resolver checks the whole exchange before applying it.
If the player lacks the Light or any part of the exchange is unavailable, the response stays visible and disabled.
Only unlocked planets participate, and a pair requires two different planets.
A planet with a fixed Health payment must stay lit, even when its price falls to zero.

A planet can hold up to 144 extra max Health, 24 extra Healing and 24 extra Damage from training.
A gain must fit in full.
Gains and sacrifices last for the run, subject to releases at The Crossing.
For example, a planet paying 12 Health for 12 max Health goes from 36/48 to 24/60.

- **III** selects the teacher first, then a lit student with strictly less of the chosen stat.
- **VII** allows a dark second planet to receive Damage when the first pays for both.
- **VIII** requires the planet giving up Damage to keep at least 12 Damage after the exchange.
- **IX** compares effective max Health, Healing and Damage, breaking ties in that order.
- **X** requires a lit leader in the chosen stat, including ties.
  The comparison includes all unlocked planets, even dark ones.
- **XI** accepts any lit planet tied for the least current Health among lit planets.
- **XII** lets a lit planet go dark only if another unlocked planet remains lit.
  Its second response buys 24 max Health for a dark planet, taking it from 0/48 to 0/72.
  A [restore at The Crossing](mechanics.md#10-health-and-recovery) would then take it to 24/72.

## 4. Joy

Seven houses have a [joy planet](houses.md#4-the-twelve-houses).
If it is unlocked and at full Health on arrival, the planet that gains a stat also gains 12 Fortune.
That bonus applies once per exchange, including at V where two stats improve.
In III the student receives the bonus.
The joy planet can sit out or take part.
Leave awards no bonus.

## 5. Planets in the house

A planet occupies the house if its natal sign matches the house’s sign.
Its dignity adjusts only its own positive fixed Health payment.

| Exaltation | Domicile | Neutral | Detriment | Fall |
| --- | --- | --- | --- | --- |
| −24 | −12 | 0 | +12 | +24 |

Each lit, unlocked planet rolls [Fortune](mechanics.md#113-fortune) on arrival.
A fortunate payer saves another 12 Health, down to a price of zero.
These adjustments leave Light prices, Damage sacrifices and all-Health payments unchanged.

## 6. Entry and resolution

Choosing the node commits entry before the scene appears.
If the chorus is enabled, it appears after the encounter is saved.
Reloading restores the scene and Fortune rolls.
The player can change the response and selections until confirming.
After the chart shows the result, play returns to the map.
A resolved encounter cannot resolve again.
House encounters do not advance the planet unlock count.

## 7. Scene identity and selection

The [house modules](../../client/src/data/narrative) hold 144 scenes, one per house and sign.
Each scene supplies an opening and one line per exchange, keyed by option id.
The screen supplies Leave and the [terms](../../client/src/copy/exchange.ts).
A Prince meets the same scene on every visit to a given house.
The encounter stores its house and sign in the scene id, such as `house-07-capricorn`.
