# Space Prince — Mechanics

The maintained reference for relational encounters: the rules and the reasoning behind them.
The implementation lives in `client/src/game/` (`turn.ts`, `relational.ts`, `combust.ts`, `necessity.ts`, `score.ts`); when this document and the code disagree, investigate which is stale rather than assuming either is right.
Narrative encounters are specified in [ENCOUNTERS.md](ENCOUNTERS.md) and their references in [HOUSES.md](HOUSES.md); data shapes in [STATE.md](STATE.md); chart construction in [CHART.md](CHART.md); map topology in [MAP.md](MAP.md).

**Number model — the sexagesimal lattice.** The mechanics use the arithmetic of their source material: the 360° circle.
Stat divisions in relational encounters produce whole numbers without rounding.
Effective stats are multiples of `12` — the smallest number every aspect fraction (§9) divides — so halves, thirds, quarters, and sixths of any stat are integers.
Max Health is the tension at which a planet combusts, also a multiple of `12` (§10).
Necessity adds a sixth of a planet's max Health for each of three Fortune rolls it misses (§11.3).
On the player's chart its addition is limited to the planet's Health, and a planet with none left combusts.
Probabilities are stated in sixtieths (§7); percentages appear only as glosses.
Lattice membership is an invariant: never introduce a buff, multiplier, or knob that steps off it.
Exempt from the lattice: the planet-unlock schedule (`2^i` — temporal pacing, not an operand), the seven planets themselves, and economy numbers (Light totals, the Light a house option expends) — sums, never divided.
Tension accumulates toward deterministic combustion at max Health, and is capped there — a combusted planet holds tension equal to its max Health, never more.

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

Each planet has a gameplay role — a stat profile that matches its astrological archetype (see [PLANETS.md](../writing/PLANETS.md)).
The role is the player's first read on the planet; the stats are the role's mechanical expression.
The short display label per planet (e.g., "the warrior") lives in `client/src/game/data.ts` as `PLANET_ROLE`.

- **Sun** — balanced presence in every stat; the centered self.
- **Moon** — top Healing, fragile elsewhere; the reflective interior.
- **Mercury** — top luck, average elsewhere; paradox, the turn.
- **Venus** — strong Healing with more Health and less luck than the Moon; beauty, relation, the sensed world.
- **Mars** — top Damage, brittle elsewhere; the decisive cut.
- **Jupiter** — balanced and generous across all stats; expansion, gift.
- **Saturn** — top Health, slow elsewhere; limit, time, endurance.

Current base values live in [`PLANET_BASE_STATS`](../../client/src/game/data.ts), the base stat table the game reads.

Base values are authored as small integers and multiplied by `12` during chart generation.
Buffs (§4) add `+12`, so every effective stat stays on the 12-lattice — every aspect fraction (§9) of every magnitude is an integer.

**Balance (open).**
These provisional values are being tuned through playtesting; the simulation findings are collected in [issue #12](https://github.com/kronosapiens/SpacePrince/issues/12).

## 3. Chart Generation

Every chart — player or opponent — comes from one generator: real ephemeris positions for a birth moment and place, via `astronomy-engine` (`client/src/astronomy/compute.ts`).
There are no fabricated skies.
Onchain, the ephemeris runs only at mint, and each Other is a minted Prince ([SCREENS.md §3.4](../presentation/SCREENS.md#34-npc-opponents-relational)).

- **Player** Princes use the player's real birth data: ISO datetime, latitude, longitude.
- **Opponent, dev, and preview** charts (`seededChart`) use a deterministic-random birth — a seeded moment over ~200 years and a random place — so they are reproducible from the seed yet astronomically real.

For a given moment and place it computes:

- apparent **geocentric** ecliptic longitude per planet, in the tropical zodiac (ecliptic of date) — the frame astrology uses, so Mercury stays within `±28°` of the Sun and Venus within `±47°`
- Ascendant from local sidereal time and the obliquity of date
- sect (`isDiurnal`) from whether the Sun is above the horizon at birth

Sign, dignity, element/modality, and buffs derive from longitude the same way regardless of source (sign = `floor(longitude / 30)`).
The onchain version of this computation is the subject of [CHART.md](CHART.md).

## 4. Stat Buffs

Buffs are additive at generation, always in `+12` steps, so effective stats stay on the 12-lattice.
A planet's effective stat is base + buffs — the value used in relational encounters.

Element — each element buffs the one stat it expresses:

| Element | Damage | Healing | Health | Luck |
|---------|:------:|:-------:|:----------:|:----:|
| Fire    |  +12   |         |            |      |
| Water   |        |  +12    |            |      |
| Earth   |        |         |    +12     |      |
| Air     |        |         |            | +12  |

Modality — three of the four stats; modality does not touch luck:

| Modality | Damage | Healing | Health | Luck |
|----------|:------:|:-------:|:----------:|:----:|
| Cardinal |  +12   |         |            |      |
| Mutable  |        |  +12    |            |      |
| Fixed    |        |         |    +12     |      |

Sect — a conditional `+12 luck`, the companion to Air.
A planet gains it when its sect matches the chart's.
Chart sect is `Day` when the birth is diurnal, else `Night`; sect changes nothing but luck.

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

1. **The Other's action → your chart.** The announced action lands on your acting planet and propagates through your web (§9); combustion is resolved there.
2. **Your action → the Other's chart.** Read *after* phase 1 — so if the Other's action combusted your acting planet, your action outputs nothing; it is **preempted**.

The Other's action is precommitted (§5), so you choose with full information.
Choosing which planet acts is choosing which planet takes the announced action, and it acts only if it survives.
Preemption only fires on combustion — a planet the announced action leaves lit acts at full stat.

Base amount is the stat for the action:

- Damage: `affliction`
- Heal: `testimony`

Raw direct amount:

- `raw = baseStat` — no multipliers; there are no crits (§7)

Magnitude is the planet's own stat; sect and element/modality buffs (§4) are the only sources of contextual strength.

## 7. Randomness

Randomness never decides how a committed action resolves; it only decides what is revealed next.

When the player commits an action, its full outcome — Damage, Heal, propagation, combustion, Light — is computable from state the client already holds.
The client renders the resolution immediately; the transaction confirms the same result behind the animation.
There are no crits and no hidden rolls: anything derivable before commitment is shown (client honesty, [SCREENS.md §1.1](../presentation/SCREENS.md#11-client-honesty)), and anything not derivable is genuinely unknown to everyone — including the contract — until the transaction lands.

Fresh randomness enters only where the game is already pausing to reveal something new, and every reveal rides a transaction the player is already waiting on:

- **Map creation.** The map seed comes from a VRF request; from it derive node content ([MAP.md](MAP.md)) and opening uncombust rolls (§11.3).
  These are settled and displayed before the first node is entered.
- **Relational encounter arrival.** Both charts receive necessity before the first action (§11.3).
  In the prototype, each chart's opening tension uses a separate seeded stream from the other's and from the turn sequence.
  The Other's first move is drawn after its necessity, because some rulers read its Health (§11.4).
- **Turn boundaries.** The transaction that resolves turn N also draws the opponent's next precommit — planet and verb (§5, §11.4).
  By the time the resolution animation finishes, the next move has landed.
  Randomness in relational encounters is not knowing what comes next — never not knowing what your committed action will do.

Narrative choices roll nothing: every option's effect is determined and previewed before commitment ([ENCOUNTERS.md](ENCOUNTERS.md)).

Luck is therefore not a stat used during relational turns.
Damage, Healing, and Health decide what a planet does inside an encounter; luck decides uncombust rolls and relief from necessity.
The **fortune roll**, `luck / 120` — in sixtieths, `(luck/2) / 60` — is the one luck-based probability: the chance a combusted planet uncombusts at a map opening, and the chance each of a planet's three necessity rolls adds nothing (§11.3).
One roll, one name: the UI surfaces it as `Fortune`, and a planet's displayed Fortune is its odds wherever fate is asked.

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
The conjunction is classically not an aspect but **co-presence** ([ASTROLOGY.md](../research/ASTROLOGY.md)): planets in one sign do not behold each other across the circle — they share a place, so an action that lands on one lands on the household.
Its `+1` is the absence of transmission, not its maximum; "wider arc, stronger effect" governs the four aspects, and the conjunction sits outside it.
The angle→effect mapping is piecewise by design: separations of 30° and 150° transmit nothing — signs that cannot see each other are in **aversion**.
This preserves the traditional strength ordering — trine over sextile, opposition over square, the conjunction most powerful of all.
Rejected: flat multipliers (`±0.5`, `−1`) — they left sextile and trine mechanically identical and contradicted the tradition's aspect hierarchy.
Rejected: strict monotonicity in arc (conjunction on the same rule) — it would rank same-sign planets weakest, inverting the tradition and draining the intensity a same-sign cluster should carry.

Rules:

- one-hop propagation from active source to connected targets
- magnitude: `abs(directAmount * aspectMultiplier)` — exact, since every denominator divides every effective stat (§2)
- negative multipliers invert the valence (`Affliction <-> Testimony`)
- propagation applies the same integer effect model as direct effects
- combusted targets are skipped
- unfielded targets are skipped — only the roster conducts (§11.1)
- combustion resolves before propagation: if the action combusts the planet it lands on, that planet conducts nothing onward — propagation is short-circuited, not computed then negated

## 10. Combustion

Each planet's tension rises **at most once** per turn — by the direct action if it is the acting planet, otherwise by a single propagated ripple if aspected to it.
Combustion is checked once, at that application, and only when tension rises.

Tension accumulates toward **max Health**, the total a planet can take.
**Health** is what a planet has left, its max Health less its tension; [SCREENS.md §1.2](../presentation/SCREENS.md) holds the player-facing words.
A planet combusts **the moment its tension reaches its max Health** — deterministic, no roll:

- Max Health is `base.resolve + buffs.resolve` (§4), in the same units as Damage and Healing.
- combust when `tension >= resolve`

**Provisional maximum for future run upgrades: a max Health of 180 per planet**, including base stats, placement bonuses, and run bonuses.
At 2° per point, this fills one Health arc.

Max Health reads directly as how much tension a planet absorbs before it goes out — durable planets soak many actions; fragile ones fold in a few.
Tension **below** max Health is recoverable: a planet never combusts from a hit that leaves it under the line, and healing can restore its Health in full.
During an exchange, the player can read the exact combustion outcome before acting.
Relational entry adds Necessity (§11.3), so preparation must account for its possible amounts.

Tension is **capped at max Health** — a combusted planet holds `tension = resolve`, never more.
Within encounters, combustion is terminal: a combusted planet is zero-output, takes no further tension, is not healed, and is skipped by propagation.
Heal defends Health; it never resurrects.

The cap makes combustion **derived state**: a planet is combusted exactly when `tension >= resolve`, so no combust flag is stored anywhere ([STATE.md](STATE.md)) — tension is the whole per-planet state.

A combusted planet returns only by **uncombusting**, and uncombusting never happens in relational encounters.
Two processes exist: the map-boundary fortune roll (§11.3) and narrative revival choices ([ENCOUNTERS.md §3](ENCOUNTERS.md#3-how-an-option-resolves)).
Both return the planet at `tension = resolve / 2` — back, but scarred, with half its max Health already spent.
Combustion is intended to be **frequent and recoverable**.
A strong Mars can combust a clean Moon in one action, while a clean Saturn survives that action.
Revival choices appear at the four angles, where the planet gives up one step of a stat to return ([ENCOUNTERS.md §1](ENCOUNTERS.md#1-places-and-exchanges)), alongside the boundary rolls.
Combustion scores only under Saturn's rule (§12); under every other ruler, combusting an opponent planet is a trade: stopping its later actions against forfeiting the harvest banked on it.

**Dignity is not an input to relational encounters.** Essential dignity (a planet's strength by sign — domicile, exaltation, detriment, fall) is reserved for the **house-encounter** system ([HOUSES.md](HOUSES.md)), where a planet in the encounter's house makes the terms of its choices better or worse ([ENCOUNTERS.md §5](ENCOUNTERS.md#5-planets-in-the-house)).
The chart still computes each planet's dignity; relational encounters simply do not read it.

## 11. Encounter / Map / Run Flow

The game's progression is layered:

- **Encounter** — one node traversal (relational or narrative).
  A relational encounter resolves in a fixed number of turns **equal to the map number** — 1 turn on map 1, up to 7 turns on map 7 (§11.1); narrative encounters resolve one decision with immediate consequences ([ENCOUNTERS.md](ENCOUNTERS.md)).
- **Map** — one Sephirot-tree (per [MAP.md](MAP.md)).
  The player walks a path from L1 to L7, one encounter per node entered: 1 to 11 per map, depending on the layout and route.
- **Run** — **up to seven maps** (`MAPS_PER_RUN` in `client/src/game/run.ts`).
  After completing a map, the player crosses into the next, which is generated at the crossing.
  The structure is similar to FTL's sectors.
- **Run end** — a run ends on whichever comes first: **full combustion** (every planet the player fields combusts) or **completion** (the seventh map is finished).
  Combustion is early failure — dying before the final boss, in Slay the Spire / FTL terms; completion is the full passage.
  Either way, the run's **final Light (§12)** is its permanent record, inscribed as a star in the NFT field ([NFT.md](../presentation/NFT.md)).

Per encounter:

- Every relational encounter has a **ruler**, chosen when the encounter starts from the planets the player holds (§11.1).
  The Other is then a chart whose Ascendant that planet rules (`RULERSHIP` in `client/src/game/data.ts`, `chartRuler` in `chart.ts`).
  One planet drives three surfaces: the node's colour on the map, the relational theme ([MUSIC.md](../presentation/MUSIC.md)), and the encounter's scoring rule (§12).
  Narrative encounters use their house's [fixed game ruler](HOUSES.md#1-what-a-house-fixes) for presentation.
- Both charts receive **Necessity at relational entry** (§11.3), up to half of each fielded planet's max Health as tension: the player adds it to carried tension, while the Other begins with fresh state.
  Fortune can leave a planet with no added tension, and every fielded planet on the Other's chart arrives lit.
- Opponent planet is drawn randomly each turn from its non-combusted **fielded** planets (the roster mirrors the player's unlock tier, §11.1), at odds the ruler sets (§11.4).
  The VRF request for turn N+1 happens at turn N's resolution — the encounter arrival request covers the first — so the reveal rides a transaction already in flight (§7).
- The opponent's action verb is drawn stat-weighted and precommitted at the same time (§5, §11.4).
- If all fielded opponent planets combust before the final turn, the encounter ends early.
- Once the outcome settles, the encounter stays on screen until the player continues to the map.

The player's tension and combust state **persist across encounters and across maps within a run**.
Each map opening applies uncombust rolls without adding tension (§11.3).
A new run begins with zero tension; the first relational entry applies its first Necessity sweep.

### 11.1 Planet Unlock Schedule

A Prince's chart is fixed at mint, but planets are unlocked progressively as a **function of cumulative relational encounter count** across the player's lifetime — not per run.
Narrative encounters do not count.
The unlock order follows the **Macrobian ascent** (the Hellenistic ordering of the soul's ascent through the planetary spheres, Earth outward).
The Moon is present from the first encounter; each subsequent planet unlocks at a cumulative count of `2^i` for `i = 0..5` (`UNLOCK_THRESHOLDS` in `client/src/game/data.ts`):

| Cumulative relational encounters | Unlock | Total planets |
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
A Prince's first run opens on a fixed first map with four relational encounters on every route, so the player leaves it holding the Moon, Mercury, Venus and the Sun ([MAP.md §4](MAP.md#4-seeding)).

**Encounter length and the mirrored opponent.** Relational encounter length is the **map number**: 1 turn on map 1, 2 on map 2, up to 7 on map 7.
Difficulty therefore ramps on two axes.
The opponent's *roster* mirrors the player's unlock tier — Moon vs Moon at the first encounter, up to a full seven-vs-seven — so the challenge grows with the player's own chart rather than throwing a seven-planet opponent at a single-planet newcomer.
Encounter *length* rides the run instead: one-turn encounters on the first map, full arcs on late maps.
Necessity applies at every relational opening without a depth multiplier; the player's existing tension carries forward.
On a first run the unlock schedule and the map number rise roughly together, so the two ramps stay aligned; for a veteran at full roster, length reads purely as stakes.
Both sides may send the same planet on more than one turn, so a one-planet player still plays every turn with the Moon alone.
Only fielded planets conduct: propagation (§9) ripples through the roster's aspect web alone, so an unfielded planet takes nothing, passes nothing on, and scores nothing — the web the game resolves is the web the chart draws.
Rejected: fixed 3-turn encounters — the final turn made damaging for setup dead and the initial tension was too deep to drain in three turns, so the first and last turns were near-forced and the build beat never became necessary; and three random draws could meet at most three planets of a seven-planet roster.

Each unlock happens **between encounters**, on the Map screen: surfacing from the encounter that crossed a threshold presents the new planet's introduction card, and on dismissal the planet stands lit in its computed sign on the chart ([SCREENS.md §3.6.2](../presentation/SCREENS.md#362-the-info-card-summoned-and-queued)).

A planet enters the **relational-encounter ruler rotation** when it unlocks.
Before that threshold, no relational encounter may be ruled by it; narrative encounters keep their house-derived rulers independently.
Each relational node's roll fixes an order of the seven planets, and the encounter's ruler is the first planet in that order the player holds when the encounter starts.
Every held planet is therefore equally likely to rule, and the ruler does not change on a later unlock.
Before the encounter starts the map shows the ruler the node would have now, so an unlock can change a node ahead, and only ever to the newly unlocked planet ([SCREENS.md §4.3](../presentation/SCREENS.md#43-node-generation)).
The Other is then found to fit the ruler: the client prototype generates Other charts until one has an Ascendant that planet rules.
Onchain, the Other is a minted Prince with that ruler, picked at arrival; how the contract finds one remains unspecified.

The Prince NFT artifact reveals planets on the same schedule: an unrevealed planet renders as a **ghost** at hairline weight (per [STYLE.md](../presentation/STYLE.md)), present as potential but not yet awakened.
See [NFT.md](../presentation/NFT.md).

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
The Tree of Life checks the whole map's [canonical pattern](MAP.md#canonical-reference) on completion, whatever route the player took.

The game and the balance planner evaluate the same resolved actions.
The Hermit requires completing two consecutive maps without entering a house, anywhere in the same run.
The Pacifist checks the choice of Heal even if a hard aspect deals Damage.
The Whole Choir counts distinct planets that generated Light under the ruler's rule (§12).
Unscathed counts combustion at encounter entry, during turns and in houses, even if the planet returns before the map ends.
A Change of Heart compares the acting planet's current Damage and Healing with their order at the start of the run.
An initial tie cannot qualify.
The Philosopher’s Stone counts each stat grown on a planet even if the player later gives it up.

### 11.3 Necessity at relational openings and revival at map openings

Necessity is the tension a chart brings into a new situation; Fortune offers relief from it.
It applies to both charts at every relational encounter opening, by one rule (`client/src/game/necessity.ts`).
Each fielded planet rolls Fortune (`luck / 120`, §7) three times, and each miss adds a sixth of its max Health as tension.
A planet takes between none and half of its max Health, and the higher its Fortune the less it takes.
Its average is half its max Health times its chance of missing a roll.
Max Health is a multiple of `12`, so every amount is a whole number.

**The player.** The player's state carries forward (`applyNecessity`).
Each available fielded planet adds its Necessity to the tension it already carries, capped at max Health.
A planet whose tension reaches max Health combusts.
A planet carrying no tension always survives the opening: the most it can take is half its max Health.

**The Other.** Each other chart begins with fresh state (`applyOtherNecessity`), so every fielded planet arrives lit.
The intent is that an Other arrives with its Health between a half and two-thirds of its max Health; on base stats the chart averages 40% of its max Health as tension.

Combusted and unfielded planets receive nothing.
There is no map-depth multiplier, and necessity does not propagate or award Light.
If Necessity combusts the player's entire fielded roster, the encounter resolves with zero actions and zero Light.
Clearing that encounter still advances the lifetime relational encounter count; a newly unlocked planet can keep the run alive.

Map openings apply revival only: each combusted fielded planet rolls Fortune and, on success, returns at half Health (§10).
Available planets retain their existing tension, and revived planets receive no further tension at the boundary.
A new run starts at zero tension, with no combusted planets to revive.
Narrative entry applies no Necessity, and relational entry provides no resurrection.

The map seed determines revival in a separate stream from node content; results are applied and displayed before the first node is entered (§7).
At relational arrival, both Necessity sweeps settle before the first action and are visible on their respective charts.
Encounter length still increases with map number, while repeated necessity adds to the player's carried tension and revival provides a way back from combustion.
An earlier balancing study of the player's Necessity, made under a different rule, is summarised on [PR #18](https://github.com/kronosapiens/SpacePrince/pull/18#issuecomment-6457613560).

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

Health is read as the Other's chart stands when the move is drawn: after its Necessity for the first move (§11.3), and after the turn's resolution for each later one.
The rule reads the two charts as they stand and the action just resolved, and never tries moves out, so it needs no further VRF request and stores nothing ([STATE.md](STATE.md), "Randomness").

## 12. Scoring (Light)

UI label: `Light`.

Light sums integer magnitudes from the turn log, or max Health, which is a multiple of `12`.
What gathers it is decided by the encounter's **ruler** (§11): each ruler admits a different set of beats (`RULER_RULES` in `client/src/game/score.ts`).
Only effects on the Other's chart generate Light, direct and propagated alike.
As a general rule, each condition should offer roughly the same potential to generate Light.

| Ruler | Counts | Acting planet | Payout |
|---|---|---|---|
| Venus | Heal | Any | Applied magnitude |
| Mars | Damage | Any | Applied magnitude |
| Jupiter | Accord | Any | Applied magnitude |
| Mercury | Contrary | Any | Applied magnitude |
| Moon | Either | Least Health | Applied magnitude |
| Sun | Either | Most Health | Applied magnitude |
| Saturn | Combustion | Any | Target's max Health |

`Accord` means that a resolved beat has the same polarity as the Other's announced action.
`Contrary` means that it has the opposite polarity.
Each beat is checked after any aspect inversion, so one action can produce both Accord and Contrary beats.

Under the Moon and the Sun only one of the Prince's planets generates Light: the lit planet with the least Health under the Moon, and the one with the most under the Sun.
Health is read before the turn resolves, and planets tied for least or most all count.

Per turn, the resolution is read as **beats** — the direct hit and each propagation hop, with a combust marker wherever a hit combusts a planet — and `lightGain` is the sum of the beats the ruler admits.
The projection preview produces the same beats, so a previewed Light and an awarded one are one function.
The run's `light` accumulates `lightGain`.

Applied-magnitude rules pay the actual magnitude after clamping, not the attempted magnitude.
A hit that causes combustion remains an applied-effect beat and also emits a separate combust marker.
Only Saturn admits the marker, and Saturn pays the target's max Health rather than the hit magnitude.

Under Venus only real reductions count — healing a planet already at zero tension scores nothing — so each turn is a two-beat: Damage to set up, Heal to cash.
Under Mars the two-beat inverts.
Mercury and Jupiter instead ask whether each effect runs contrary to or in accord with the Other's announced action.
The rule is stated on the encounter screen for the whole encounter, beneath a sentence saying what the Other seeks from the exchange ([SCREENS.md §3.7](../presentation/SCREENS.md#37-chrome)), and the node's colour on the map is the same ruler, so a route is chosen with the rotation in view.

Venus and Mars partition effects on the Other's chart by absolute polarity.
Mercury and Jupiter partition them by polarity relative to the Other's announced action.
The Moon and the Sun divide them by which of the Prince's planets acts.
Within the unlocked rotation every planet is equally likely to rule (§11.1).
Before Mercury unlocks, every relational encounter is necessarily Moon-ruled.

A run's remaining **Light** is its permanent output.
When the run ends — combustion or completion (§11) — that value shapes a star in the Prince's NFT field ([NFT.md](../presentation/NFT.md), "The Star-Field").
Nothing else about the run is recorded: not how it ended, not which planets combust.
Only the Light, and the star it shapes.

What Light is, and so what these conditions are held to, is defined in [intent.md](../intent.md#premise).

## 13. Interaction Chart Semantics

The per-turn readout of the Other's precommit — planet, verb, amount — is the sentence above the wheels, specified in [SCREENS.md §3.7](../presentation/SCREENS.md#37-chrome); the earlier dev-console table this section described is retired.

## 14. Prototype Scope

Intentionally out of scope for the current prototype:

- metaprogression and the economy around mints and runs ([#31](https://github.com/kronosapiens/SpacePrince/issues/31))
- production persistence migrations (a schema change wipes the local save)
- the final balance pass ([#12](https://github.com/kronosapiens/SpacePrince/issues/12))
- onchain integration: the client computes charts with the JS `astronomy-engine`, and the Cairo port is tracked in [CHART.md](CHART.md)
