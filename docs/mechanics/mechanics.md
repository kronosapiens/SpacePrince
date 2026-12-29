# Space Prince — Mechanics

The maintained reference for relational encounters: the rules and the reasoning behind them.
The implementation lives in `client/src/game/` (`turn.ts`, `relational.ts`, `combust.ts`, `fortune.ts`, `score.ts`); when this document and the code disagree, investigate which is stale rather than assuming either is right.
Narrative encounters are specified in [encounters.md](encounters.md) and their references in [houses.md](houses.md); data shapes in [state.md](state.md); chart construction in [chart.md](chart.md); map topology in [map.md](map.md).

**Number model — the sexagesimal lattice.** The mechanics use the arithmetic of their source material: the 360° circle.
Stat divisions in relational encounters produce whole numbers without rounding.
Effective stats are multiples of `12` — the smallest number every aspect fraction (§9) divides — so halves, thirds, quarters, and sixths of any stat are integers.
Stamina (maximum Health) is a multiple of `12` (§10).
Fortune uses the full circle of 360 (§11.3).
Each 12 points of Fortune adds 12 chances in 360, or 1 in 30.
Lattice membership is an invariant: never introduce a buff, multiplier, or knob that steps off it.
Exempt from the lattice: the planet reveal schedule (`2^i` — temporal pacing, not an operand), the seven planets themselves, and economy numbers (Light totals, the Light a house option expends) — sums, never divided.

## 1. Entities

- Planets: `Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn`
- Signs: 12 zodiac signs.
- Each planet placement stores:
  - `sign`
  - `element`
  - `modality`
  - `dignity`
  - `base` stats
  - `buffs` stats

## 2. Roles and Base Stats

Each planet has a gameplay role — a stat profile that matches its astrological archetype (see [planets.md](../writing/planets.md)).
The role is the player's first read on the planet; the stats are the role's mechanical expression.
The short display label per planet (e.g., "the warrior") lives in [flavor.ts](../../client/src/copy/flavor.ts) as `PLANET_ROLE`.

- **Sun** — balanced presence in every stat; the centered self.
- **Moon** — top Healing, fragile elsewhere; the reflective interior.
- **Mercury** — top Fortune, average elsewhere; paradox, the turn.
- **Venus** — strong Healing with more Health and less Fortune than the Moon; beauty, relation, the sensed world.
- **Mars** — top Damage, brittle elsewhere; the decisive cut.
- **Jupiter** — balanced and generous across all stats; expansion, gift.
- **Saturn** — top Health, slow elsewhere; limit, time, endurance.

Current base values live in [`PLANET_BASE_STATS`](../../client/src/game/data.ts), the base stat table the game reads.

Base values are authored as small integers and multiplied by `12` during chart generation.
Buffs (§4) add `+12`, so every effective stat stays on the 12-lattice — every aspect fraction (§9) of every magnitude is an integer.

**Balance (open).**
Use [evaluation.md](../evaluation.md) to compare changes to these provisional values across strategies and starting charts.

## 3. Chart Generation

Every chart — player or opponent — comes from one generator: real ephemeris positions for a birth moment and place, via `astronomy-engine` (`client/src/astronomy/compute.ts`).
There are no fabricated skies.
Onchain, the ephemeris runs only at mint, and each Other is a minted Prince ([screens.md §3.4](../presentation/screens.md#34-npc-opponents-relational)).

- **Player** Princes use the player's real birth data: ISO datetime, latitude, longitude.
- **Opponent, dev, and preview** charts (`seededChart`) use a deterministic-random birth — a seeded moment over ~200 years and a random place — so they are reproducible from the seed yet astronomically real.

For a given moment and place it computes:

- apparent **geocentric** ecliptic longitude per planet, in the tropical zodiac (ecliptic of date) — the frame astrology uses, so Mercury stays within `±28°` of the Sun and Venus within `±47°`
- Ascendant from local sidereal time and the obliquity of date
- sect (`isDiurnal`) from whether the Sun is above the horizon at birth

Sign, dignity, element/modality, and buffs derive from longitude the same way regardless of source (sign = `floor(longitude / 30)`).
The onchain version of this computation is the subject of [chart.md](chart.md).

## 4. Stat Buffs

Buffs are additive at generation, always in `+12` steps, so effective stats stay on the 12-lattice.
Effective stats include the base, placement bonuses, changes during the run and any Fortune bonus for this encounter (§11.3).

Element — each element buffs the one stat it expresses:

| Element | Damage | Healing | Health | Fortune |
|---------|:------:|:-------:|:----------:|:----:|
| Fire    |  +12   |         |            |      |
| Water   |        |  +12    |            |      |
| Earth   |        |         |    +12     |      |
| Air     |        |         |            | +12  |

Modality affects Damage, Healing and Health.

| Modality | Damage | Healing | Health | Fortune |
|----------|:------:|:-------:|:----------:|:----:|
| Cardinal |  +12   |         |            |      |
| Mutable  |        |  +12    |            |      |
| Fixed    |        |         |    +12     |      |

Matching sect adds 12 Fortune.
Chart sect is `Day` when the birth is diurnal and `Night` otherwise.

| Sect  | Planets              |
|-------|----------------------|
| Day   | Sun, Jupiter, Saturn |
| Night | Moon, Venus, Mars    |

Mercury has no fixed sect — it takes `Day` or `Night` from its solar phase (ecliptic longitude relative to the Sun), then matches the chart the same way.

## 5. Action and Valence

Each turn, both sides commit one planet to one of two actions.

- **Damage** — uses the planet's `affliction` stat.
- **Heal** — uses the planet's `testimony` stat.

Damage is how much tension a planet creates, and Healing how much it heals; tension is what a planet has accumulated.

Action is set per side:

- **Player side:** explicitly chosen.
  Selecting a planet fans out the two actions; the player picks one.
- **Opponent side:** randomly drawn and precommitted.
  The verb is a stat-weighted random draw — `P(afflict) = affliction / (affliction + testimony)`, `P(testify) = 1 - P(afflict)`.
  Under Jupiter and Mercury it is drawn twice (§11.4).
  It is locked at turn start and surfaced to the player — alongside the already-revealed opponent planet — before the player chooses, so the player always acts with full information.

## 6. Direct Resolution

Resolution is **sequential**, in two phases, rather than the simultaneous trade of FTL.
From Slay the Spire it keeps the announced intent (see [intent.md](../intent.md), Influences): the Other's action is announced, you choose, the Other's action resolves, then yours.

1. **The Other's action → your chart.**
   The Other's announced action lands on the planet you chose.
   If it goes dark, the hit stops there and your reply is **preempted**.
2. **Your action → the Other's chart.**
   If your planet stays lit, it replies at full strength after the incoming action finishes resolving.
   The same propagation rule applies on both charts (§9).

Sending a planet that will go dark can protect the rest of your chart at the cost of your reply.

The magnitude of an action is the planet's effective Damage or Healing (§4), including any Fortune bonus shown before the player chooses.

## 7. Randomness

Randomness never decides how a committed action resolves; it only decides what is revealed next.

When the player commits an action, its full outcome — Damage, Heal, propagation, combustion, Light — is computable from state the client already holds.
The client renders the resolution immediately; the transaction confirms the same result behind the animation.
There are no crits and no hidden rolls: anything derivable before commitment is shown (client honesty, [screens.md §1.1](../presentation/screens.md#11-client-honesty)), and anything not derivable is genuinely unknown to everyone — including the contract — until the transaction lands.

Fresh randomness enters only where the game is already pausing to reveal something new, and every reveal rides a transaction the player is already waiting on:

- **Map creation.** The map seed determines the [layout and encounter types](map.md#4-seeding).
- **Encounter arrival.** A relational encounter draws the ruler, the Other and the opening move.
  Each chart uses its own random stream for Fortune rolls (§11.3), separate from the opening draw.
  A narrative encounter draws the house, then [responses](encounters.md#1-choosing-an-exchange) for the scene the Prince’s chart determines.
- **Turn boundaries.** The transaction that resolves turn N also draws the opponent's next precommit — planet and verb (§5, §11.4).
  By the time the resolution animation finishes, the next move has landed.
  Randomness in relational encounters is not knowing what comes next — never not knowing what your committed action will do.

The prototype uses [local seeds](state.md#randomness) for these draws.

## 8. Tension Value Model

Tension is integer-valued — every direct and propagated effect is a whole number.

## 9. Aspects and Propagation

The four aspects carry **circle-fraction** multipliers — each aspect's share of the 360° circle; hard aspects invert.
The conjunction stands apart — union, not aspect:

- Conjunction (0°): `+1` — co-presence; full conduction
- Sextile (60°): `+1/6`
- Square (90°): `-1/4`
- Trine (120°): `+1/3`
- Opposition (180°): `-1/2`

An aspect is a transmission across distance — *aspectus*, beholding — so the multiplier is readable off the chart itself: the wider the arc, the stronger the effect; soft aspects transmit, hard aspects invert.
In classical astrology, a conjunction is **co-presence** ([astrology.md](../research/astrology/astrology.md)).
Planets in one sign share a place, so when an action spreads between them it travels at full strength (`+1`).
“Wider arc, stronger effect” governs the four aspects alone.
The angle→effect mapping is piecewise by design: separations of 30° and 150° transmit nothing — signs that cannot see each other are in **aversion**.
This preserves the traditional strength ordering — trine over sextile, opposition over square, the conjunction most powerful of all.
Rejected: flat multipliers (`±0.5`, `−1`) — they left sextile and trine mechanically identical and contradicted the tradition's aspect hierarchy.
Rejected: strict monotonicity in arc (conjunction on the same rule) — it would rank same-sign planets weakest, inverting the tradition and draining the intensity a same-sign cluster should carry.

**A direct hit that brings a planet to zero Health stops there**, even in a conjunction.
If the planet stays lit, the action travels one hop to each connected planet that is lit and fielded (§11.1).
If one of those planets goes dark, the others still receive their effects.

Each connection carries `abs(directAmount * aspectMultiplier)`, using the full action amount including any Fortune bonus (§6).
The result is a whole number because every denominator divides every effective stat (§2).
Negative multipliers turn Damage into Healing and Healing into Damage.
Each planet applies its own Health limits, so even a Heal on a planet at full Health can spread.

## 10. Health and recovery

A planet’s **Stamina** (maximum Health) is its base Resolve plus placement bonuses and gains from this run.
**Health** is Stamina less tension.
[Stored tension](state.md#stored-derived-evented) ranges from zero to Stamina.
**Combustion** is the moment a planet's Health reaches zero.
The planet is dark at zero Health and lit at any positive Health.

**A restore adds Health up to the planet's maximum, even from zero.**
Any revealed planet missing Health can receive a restore unless the offer narrows the choice.
Restoring 12 Health takes a planet from 0/48 to 12/48 or from 6/48 to 18/48.

In a relational encounter, only lit planets can act or receive an action, including Heal.
The preview shows when combustion will stop a hit from spreading (§9) and when the player's planet will lose its reply (§6).
Under Saturn, each of the Other's planets that goes dark awards its max Health in Light (§12).

Health carries across encounters and maps.
At The Crossing after each of the first six maps, a revealed planet can recover up to 24 Health per purchase, even from zero.
A restore costs 48 Light after map I and rises by 12 per map to 108 after VI.
A lit planet can release one earned 12-point gain per visit for 12 Light if it stays lit.
The last Crossing offers one release of all positive gains, including those on dark planets.
Reset all undoes the current visit until Continue confirms it.

[House offers](encounters.md#3-how-an-option-resolves) can change Stamina and restore Health in the same choice.
Changing Stamina alone leaves current Health unchanged in a house.
The occupants’ [dignity](encounters.md#5-planets-in-the-house) affects which responses appear.
Dignity has no effect on relational encounters.

## 11. Encounter / Map / Run Flow

The game's progression is layered:

- **Encounter** — one node traversal (relational or narrative).
  A relational encounter resolves in a fixed number of turns **equal to the map number** — 1 turn on map 1, up to 7 turns on map 7 (§11.1); narrative encounters resolve one decision with immediate consequences ([encounters.md](encounters.md)).
- **Map** — one Sephirot-tree (per [map.md](map.md)).
  The player walks a path from L1 to L7, one encounter per node entered: 1 to 11 per map, depending on the layout and route.
- **Run** — **up to seven maps** (`MAPS_PER_RUN` in `client/src/game/run.ts`).
  After completing a map, the player crosses into the next, which is generated at the crossing.
  The structure is similar to FTL's sectors.
- **Run end** — a run ends when all fielded planets reach zero Health or the player finishes the seventh map.
  Either way, the run's **final Light (§12)** is its permanent record, inscribed as a star in the NFT field ([nft.md](../presentation/nft.md)).

Per encounter:

- Every relational encounter has a **ruler**, chosen when the encounter starts from the planets the player holds (§11.1).
  The Other is then a chart whose Ascendant that planet rules (`RULERSHIP` in `client/src/game/data.ts`, `chartRuler` in `chart.ts`).
  One planet drives three surfaces: the node's colour on the map, the relational theme ([music.md](../presentation/music.md)), and the encounter's scoring rule (§12).
- In a narrative encounter, the [ruler of the sign on the house](houses.md#2-what-the-chart-supplies) supplies the colour, chorus and music.
- The player carries Health into each encounter and sees both charts’ Fortune results before the first relational turn (§11.3).
  Each of the Other's planets arrives at half its maximum Health, including map bonuses.
- Opponent planet is drawn randomly each turn from its non-combusted **fielded** planets (the roster mirrors the player's revealed planets, §11.1), at odds the ruler sets (§11.4).
  The VRF request for turn N+1 happens at turn N's resolution — the encounter arrival request covers the first — so the reveal rides a transaction already in flight (§7).
- The opponent's action verb is drawn stat-weighted and precommitted at the same time (§5, §11.4).
- If all fielded opponent planets combust before the final turn, the encounter ends early.
- Once the outcome settles, the encounter stays on screen until the player continues to the map.

A new run begins with every planet at full Health.
Crossing to the next map leaves Health unchanged.

### 11.1 Planet Reveal Schedule

A Prince’s chart is fixed at mint.
The game reveals planets as the Prince’s **lifetime count of relational encounters** grows.
Narrative encounters do not count.
The reveal order follows the **Macrobian ascent**: the Chaldean order of the planetary spheres from the Moon outward, the reverse of the soul's descent in [Macrobius](../research/astrology/kabbalah-hermetic-notes.md#the-souls-journey-through-the-spheres).
The Moon is present from the first encounter.
Each subsequent planet is revealed at a cumulative count of `2^i` for `i = 0..5` (`UNLOCK_THRESHOLDS` in `client/src/game/data.ts`).

| Cumulative relational encounters | Planet revealed | Total planets |
|-----|--------|---------------|
| 0 | Moon | 1 |
| 1 | Mercury | 2 |
| 2 | Venus | 3 |
| 4 | Sun | 4 |
| 8 | Mars | 5 |
| 16 | Jupiter | 6 |
| 32 | Saturn | 7 |

The first 32 relational encounters are effectively a tutorial — the chart fills in at exponentially spaced intervals, and the player's mechanical and symbolic literacy grow alongside the chart.
Saturn arrives last as the final teacher.
Every route through the [opening map](map.md#4-seeding) includes four relational encounters.
The first encounter reveals Mercury, the second reveals Venus and the fourth reveals the Sun just before The Crossing.

**Encounter length and the mirrored opponent.** Relational encounter length is the **map number**: 1 turn on map 1, 2 on map 2, up to 7 on map 7.
Difficulty therefore ramps on two axes.
The opponent's *roster* mirrors the player's revealed planets — Moon vs Moon at the first encounter, up to a full seven-vs-seven — so the challenge grows with the player's own chart rather than throwing a seven-planet opponent at a single-planet newcomer.
Encounter *length* rides the run instead: one-turn encounters on the first map, full arcs on late maps.
On a first run the reveal schedule and the map number rise roughly together, so the two ramps stay aligned; for a veteran at full roster, length reads purely as stakes.
Both sides may send the same planet on more than one turn, so a one-planet player still plays every turn with the Moon alone.
Only fielded planets conduct: propagation (§9) ripples through the roster's aspect web alone, so an unfielded planet takes nothing, passes nothing on, and scores nothing — the web the game resolves is the web the chart draws.
Rejected: fixed 3-turn encounters — the final turn made damaging for setup dead and the initial tension was too deep to drain in three turns, so the first and last turns were near-forced and the build beat never became necessary; and three random draws could meet at most three planets of a seven-planet roster.

After the Moon, each planet is revealed **between encounters** on the Map screen.
When the player returns to the map after crossing a threshold, the new planet’s [introduction card](../presentation/screens.md#362-the-info-card) appears.
Dismissing the card leaves the planet lit in its sign on the chart.

A planet enters the **relational-encounter ruler rotation** when it is revealed.
The [arrival draw](../presentation/screens.md#43-node-generation) gives each revealed planet an equal chance to rule a relational encounter, including planets at zero Health.
Later reveals leave the rulers of visited nodes unchanged.
The Other is then found to fit the ruler: the client prototype generates Other charts until one has an Ascendant that planet rules.
Onchain, the Other is a minted Prince with that ruler, picked at arrival; how the contract finds one remains unspecified.

House rulers follow the Prince’s natal chart regardless of which planets are revealed or lit.

The Prince NFT artifact reveals planets on the same schedule: an unrevealed planet renders as a **ghost** at hairline weight (per [style.md](../presentation/style.md)), present as potential but not yet awakened.
See [nft.md](../presentation/nft.md).

The dev setting `unlockAll` (`client/src/state/settings.ts`) reveals all seven planets regardless of the schedule; it is a development aid, never active for players.

### 11.2 Achievements

A Prince can earn 24 permanent marks, six each for Milestones, Mastery, Exploration and Commitments.
All conditions apply at once, without a declaration or gameplay reward.
A mark stays earned even if the Prince goes dark on the next turn.
Only The Seven uses the lifetime encounter count from §11.1.
All other progress belongs to one run.

The [catalogue](../../client/src/copy/achievements.ts) gives each mark's name and condition.
An Other counts only in a relational encounter.
Completing a map requires surviving its last encounter, and completing a run means finishing map seven.
The Tree of Life checks the whole map's [canonical pattern](map.md#canonical-reference) on completion, whatever route the player took.

The game and the balance planner evaluate the same resolved actions.
A Festival requires choosing [Joy](encounters.md#4-joy) in three different houses in one run.
The Hermit requires completing two consecutive maps without entering a house, anywhere in the same run.
The Pacifist checks the choice of Heal even if a hard aspect deals Damage.
The Whole Choir counts distinct planets that generated Light under the ruler's rule (§12).
Unscathed counts combustion during turns and in houses, even if the planet returns before the map ends.
A Change of Heart compares the acting planet's current Damage and Healing with their order at the start of the run.
An initial tie cannot qualify.
The Philosopher’s Stone counts each stat grown on a planet even if the player later gives it up.

### 11.3 Fortune

At the start of each relational encounter, every lit, revealed planet on both charts makes one independent Fortune roll.
Its chance of success is its Fortune out of 360.
Mercury starts at 96, the Moon and Jupiter at 72, the Sun at 48, and Venus, Mars and Saturn at 24.
Air and matching sect each add 12.
A miss leaves the planet unchanged.

On a success the planet's symbol takes the color of Fortune before the first choice.
The planet gains 12 Damage and 12 Healing for the encounter.
From the opening move onward, the bonuses affect which planet the Other chooses under Mars or Venus and the odds of Damage or Healing under every ruler (§11.4).
The result stays the same through the encounter, including on reload.
Leaving clears the bonus.
Houses and The Crossing have no Fortune roll.
Some [Joy responses](encounters.md#4-joy) raise Fortune for the rest of the run, subject to releases at The Crossing.

### 11.4 The Other's move

The ruler changes the odds of the Other's move, and a draw still decides it.
Under every ruler the move is drawn twice, and the ruler says which of the two it keeps.

| Ruler | Drawn twice | Kept |
|---|---|---|
| Venus | Planet | More Healing |
| Mars | Planet | More Damage |
| Jupiter | Action | The action the player last used |
| Mercury | Action | The action the player last used |
| Moon | Planet | Less Health |
| Sun | Planet | More Health |
| Saturn | Planet | Less Health |

Where the planet is drawn twice, two of the Other's lit fielded planets are picked at random, and the action is then one stat-weighted draw for the planet kept (§5).
The same planet may be picked twice, so every lit planet can still act, and a tie keeps the first picked.
With seven lit planets and no ties, the most favoured acts 13 times in 49 and the least favoured once, against 7 in 49 for each on an even draw.

Where the action is drawn twice, the planet is one even pick and its action is drawn twice by its stats (§5).
The action the player last used is announced if either draw gives it.
An encounter's first move has no last action, so it is a single draw.
A planet that would give that action half the time gives it three times in four.

The first move uses the Other's starting Health, and each later move uses its Health after the previous turn.
The rule reads the two charts as they stand and the action just resolved, and never tries moves out, so it needs no further VRF request and stores nothing ([state.md](state.md), "Randomness").

## 12. Scoring (Light)

UI label: `Light`.

On the Other's chart, score the direct hit and each propagated effect separately (§9).
Count only the Damage dealt and Health restored after inversions and Health limits.
Each qualifying point earns one Light, except under Saturn, which pays once per planet that goes dark.
Add the awards for the turn.
Changes on the Prince's chart earn no Light.

The Other announces Heal and your reply deals 24 Damage to a planet with 36 Stamina.
Its only connection is a square to a lit planet missing at least 6 Health.
If the target starts at 36 Health, it survives with 12 and the square restores 6 Health to the other planet.
If it starts at 24 Health, it goes dark and the square carries nothing.

| Ruler | What earns Light | Light (36 → 12 Health) | Light (24 → 0 Health) |
|---|---|---:|---:|
| Mars | Damage | 24 | 24 |
| Venus | Healing | 6 | 0 |
| Jupiter | Effects matching the Other's announced action (Accord) | 6 | 0 |
| Mercury | Effects opposite to the Other's announced action (Contrary) | 24 | 24 |
| Moon | Both Damage and Healing if the acting planet has the least Health | 30 if eligible | 24 if eligible |
| Sun | Both Damage and Healing if the acting planet has the most Health | 30 if eligible | 24 if eligible |
| Saturn | The maximum Health of each of the Other's planets that goes dark | 0 | 36 |

The Moon and Sun compare the Prince's lit, fielded planets before the turn.
All planets tied for the relevant extreme qualify and all others earn zero Light.

The [encounter screen](../presentation/screens.md#37-chrome) and the resolver use the same scorer in `client/src/game/score.ts`.
The turn log records the award in `lightGain` and the run adds it to `light`.
On return to the map, the visited node takes the ruler's colour.

Each revealed planet is equally likely to rule a relational encounter (§11.1).
Until Mercury is revealed, the Moon rules every relational encounter.

A run's remaining **Light** is its permanent output.
When the run ends — combustion or completion (§11) — that value shapes a star in the Prince's NFT field ([nft.md](../presentation/nft.md), "The Star-Field").
Nothing else about the run is recorded: not how it ended, not which planets combust.
Only the Light, and the star it shapes.

What Light is, and so what these conditions are held to, is defined in [intent.md](../intent.md#premise).

## 13. Interaction Chart Semantics

The per-turn readout of the Other's precommit — planet, verb, amount — is the sentence above the wheels, specified in [screens.md §3.7](../presentation/screens.md#37-chrome); the earlier dev-console table this section described is retired.

## 14. Prototype Scope

Intentionally out of scope for the current prototype:

- metaprogression and the economy around mints and runs ([#31](https://github.com/kronosapiens/SpacePrince/issues/31))
- production persistence migrations (a schema change wipes the local save)
- onchain integration: the client computes charts with the JS `astronomy-engine`, and the Cairo port is tracked in [chart.md](chart.md)
