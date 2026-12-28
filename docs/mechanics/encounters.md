# Space Prince — House Encounters

Each [house](houses.md) has six ordinary offers, A through F.
The [sign](../writing/scenes.md#the-sign) supplies the story.
The player chooses one response from the draw for this visit.

## 1. Choosing an exchange

On arrival, remove offers that have no [eligible selection](#3-how-an-option-resolves).
Draw up to two distinct responses from the rest, using the [occupants’ dignity](#5-planets-in-the-house) to weight the draw.
Add [Joy](#4-joy) independently when eligible.
If the player lacks the Light to pay for a drawn response, it stays visible but disabled.
Each house has at most one offer that costs Light.

Each averse house includes an ordinary response marked **No change**.
If neither an ordinary response nor Joy is available, the screen supplies **Leave**.
Otherwise the player chooses among the responses shown, even when every choice has a cost.

## 2. The twelve houses

The tables follow the [offer IDs](../../client/src/data/house-offers.ts) used by the scenes.
Planet effects apply to one lit planet unless stated otherwise.
**Any** includes unlocked dark planets.
A slash separates two planets in selection order.
**Stature** is maximum Health.
Health costs are exact, while restores show the most a planet can regain.

### Angular houses

| ID | I · Self | IV · Home | VII · Relationships | X · Achievement |
| --- | --- | --- | --- | --- |
| A | +12 Stature | Any +24 Health | −24 Health, +12 Healing / any +12 Damage | Leader −12 Health, +12 Stature / any +12 Stature |
| B | −12 Health, +24 Damage | −24 Health, +24 Stature | −12 Health / any +24 Health | Leader +12 Damage |
| C | −12 Health, +24 Healing | Any +12 Health, +12 Stature | +12 Healing | Leader +12 Healing |
| D | −12 Health, +24 Stature | Any two +12 Health each | −12 Health, +12 Healing / −12 Health, +12 Damage | Leader +12 Stature |
| E | +12 Healing | Two lit planets each pay 12 Health for +12 Stature | Two lit planets each pay 12 Health for +12 Damage | Leader −12 Health, +12 Healing / any +12 Healing |
| F | +12 Damage | Any +12 Health / +12 Stature | Any two +12 Health each | Leader −12 Health, +12 Damage / any +12 Damage |

### Favorable houses

| ID | III · Communication | V · Creativity | IX · Pilgrimage | XI · Friendship |
| --- | --- | --- | --- | --- |
| A | Any +24 Health | Any +12 Health, +12 Stature | Any two +12 Health each | Any +12 Health |
| B | +12 Health / any +12 Health | Any +12 Health, +12 Healing | +24 Health | Least Health +24 Health |
| C | Two dark +12 Health each | Any +12 Health, +12 Damage | Dark +24 Health | Dark +24 Health |
| D | Student +12 Stature | +12 Stature, +12 Healing | +12 Stature if lowest | +12 Stature |
| E | Student +12 Healing | +12 Stature, +12 Damage | +12 Healing if lowest | +12 Healing |
| F | Student +12 Damage | +12 Healing, +12 Damage | +12 Damage if lowest | +12 Damage |

### Averse houses

| ID | II · Livelihood | VI · Labor | VIII · Transformation | XII · The Hidden |
| --- | --- | --- | --- | --- |
| A | −12 Health | −12 Health | −12 Health | −12 Health |
| B | −12 Health, +24 Stature | −12 Light | −12 Damage, +24 Stature | Lose all Health, +24 Stature |
| C | −12 earned Stature, +24 Health | −24 Health, +12 Stature | +24 Stature / dark −12 Damage | Lose all Health / dark +24 Health |
| D | −12 Light | −12 Health / any +24 Health | −12 Light | −12 Health / dark +12 Healing |
| E | No change | Any +12 Health | No change | No change |
| F | +12 Stature | No change | +12 Damage | −24 Light for a dark planet to regain up to 24 Health |

## 3. How an option resolves

Only [unlocked planets](mechanics.md#111-planet-unlock-schedule) participate.
A pair requires two distinct planets.
Comparisons use effective stats on arrival, including gains and sacrifices from this run.

- **III** lessons require a student first, then a teacher with strictly more of the taught stat.
  Either can be dark if the other is lit.
  Only the student gains the stat in an ordinary lesson.
- **IX** offers D through F compare Stature, Healing and Damage on the selected planet.
  Every stat tied for lowest qualifies.
- **X** compares the offered stat across all lit planets, including those at the gain limit.
  Each planet tied for first is a leader.
- **XI B** compares current Health across lit planets and accepts ties for least.

**Stat changes** last for the run, subject to releases at [The Crossing](mechanics.md#10-health-and-recovery).
A gain must fit in full within the planet’s limits of +144 Stature, +24 Healing and +24 Damage.
Giving up Damage must leave at least 12 Damage, even on a dark planet.
Only Stature earned this run can be spent.

**Health** stays the same when a house changes Stature alone.
If the same response restores Health, apply the new capacity first.
A restore requires room for at least one point and fills up to that capacity, even from zero.
For example, II C takes a planet with 12 earned Stature from 36/60 to 48/48.

Each paying planet must have the full Health cost on arrival.
Paying the last point leaves the planet dark.
In VI C, a planet at 12/48 cannot pay 24 Health, while one at 24/48 ends at 0/60.
XII B and C take all the paying planet’s remaining Health.

**Light** must be paid in full.
Houses generate no Light.

The [resolver](../../client/src/game/narrative.ts) applies all effects together before checking for the end of the run.
In XII C the last lit planet can go dark and restore another in the same exchange.
If all unlocked planets are dark after the exchange, the run ends.

## 4. Joy

Seven houses have a Joy response.
The named planet must be unlocked and at full Health on arrival.
The response appears if its targets are also eligible.
The named planet can sit out or take part.
Only choosing Joy grants its effect.

| House | Planet | Joy response |
| --- | --- | --- |
| I · Self | Mercury | A lit planet gains 12 Fortune |
| III · Communication | Moon | Student and teacher each gain 12 Healing |
| V · Creativity | Venus | Two lit planets each gain 12 Fortune |
| VI · Labor | Mars | A lit planet regains up to 12 Health and gains 12 Damage |
| IX · Pilgrimage | Sun | A lit planet gains 12 Stature and regains 12 Health |
| XI · Friendship | Jupiter | A lit planet gains 24 Fortune |
| XII · The Hidden | Saturn | A lit planet gains 12 Stature |

[Fortune](mechanics.md#113-fortune) affects later relational encounters.
Houses have no Fortune roll.

## 5. Planets in the house

Sum the dignity of all unlocked planets in the house’s sign, lit or dark, to get `d`.
An empty house has `d = 0`.

| Exaltation | Domicile | Neutral | Detriment | Fall |
| --- | --- | --- | --- | --- |
| +24 | +12 | 0 | −12 | −24 |

Each [draw](../../client/src/game/house-draw.ts) gives a remaining response a chance proportional to its weight.
Count each response once, regardless of how many selections qualify or how many planets pay.
Dignity leaves the terms unchanged.
A response starts at 60, a sixth of the circle of 360, and every weight is a multiple of 12.

| Group | Weights |
| --- | --- |
| Angular | Free `60 + d`, paid `60 − d` |
| Favorable | First draw uniform, then `60 + d` if exactly one of the pair restores Health and `60 − d` otherwise |
| Averse | Free `60 + d`, exchange granting 24 Stature `60`, other exchanges `36`, pure loss `84 − d` |

Free responses include **No change**.
An exchange has a cost and a benefit.
A pure loss spends Health or Light without a benefit.

## 6. Entry and resolution

Choosing a node commits entry before the chorus or scene appears.
Reloading an unresolved visit reproduces the [same draw](state.md#randomness).
Choose a response and any required planets in order.
The [screen](../presentation/screens.md#32-narrative-layout-asymmetric) previews the result from the arrival state until **Continue** commits the choice.
A visit resolves once and leaves the planet unlock count unchanged.

## 7. Scene identity and selection

The [catalogue](../../client/src/data/narrative-scenarios.ts) contains 144 scenes, one per house and sign.
Each [house module](../../client/src/data/narrative/house-01.ts) supplies an opening and a line for each of A through F, plus Joy where applicable.
The scene ID includes the house and sign, such as `house-07-capricorn`.
A Prince returns to the same scene in that house, though the responses can vary by visit.
