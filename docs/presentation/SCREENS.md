# Space Prince — Screens

*The set of surfaces a player passes through, and the rules that hold them together.*

The chart is the player's anchor.
Most of the game happens on the encounter screen, in one of two configurations that share the player's chart.
Outside the encounter, the player navigates a small number of supporting surfaces.

This document holds the screen architecture: which screens exist, what each one does, and the rules that hold them together.
It records intent and constraints, not composition.
Where a surface puts things, how large, how far apart, and how fast is decided in the running client, and each value lives beside the code that uses it (`client/src/style/layout.css` and the token files named in `CLAUDE.md`).
Visual vocabulary lives in [STYLE.md](STYLE.md).
The experience the surfaces serve is described in [intent.md](../intent.md).
Mechanical resolution lives in [MECHANICS.md](../mechanics/MECHANICS.md) for relational encounters and [ENCOUNTERS.md](../mechanics/ENCOUNTERS.md) for narrative encounters.

Where this document says what is built, it describes the local prototype; where it describes mint transactions, wallets, or other Princes as opponents, it describes the intended onchain game.

The guiding principle:

> **The chart is always present, even when it isn't visible.**

---

## 1. Approach

Space Prince is structurally closer to **FTL** than to **Slay the Spire**.

FTL keeps the player's ship visible at all times — combat, narrative, and exploration all happen against the same anchor.
The narrative encounter isn't a different screen; it's a modal moment in the same view as the ship.
StS, by contrast, splits combat (cards in hand, deck/discard) from events (painted backgrounds, choice text) into entirely separate screens, because card combat doesn't translate to a narrative beat.

Space Prince inherits FTL's logic.
The player's natal chart is who they are, and most surfaces of the game are about the chart in a particular state.
Relational encounters and narrative encounters are *modes of the same encounter screen*, not separate screens — see §3.
The client makes this literal: one layout owns the player's chart across the title, the mint, the map, and both encounter configurations (`GameLayout` and `PlayerChartLayout`), and each surface supplies only what sits beside it.

This produces a small screen set: two main surfaces (encounter, map) and a handful of supporting ones (mint, title, inspection).

### 1.1 Client honesty

All game state is public onchain data; a determined player can derive anything the chain has published.
The client honors this as a rule: **it never presents derivable information as unknowable, and never frames a decision as a gamble whose outcome is already determined and readable.**
Fake mystery loses to a block explorer, and a choice made against pretend-uncertainty is a lottery, not a commitment.

Two boundaries keep the rule workable:

- **Curation is not concealment.**
  The client may foreground a summary and leave depth to other surfaces — a relational node shows the opponent's chart *ruler*, not the whole chart — so long as it never asserts that the rest is unknown.
- **Ceremonial pacing is not hiding.**
  The mint reveal dramatizes the arrival of knowledge; it withholds nothing from a choice.
  The rule bites only where the player is asked to *decide*.

When a design genuinely needs hidden information, it must be hidden onchain — entropy that doesn't exist yet (the per-map VRF request, [MAP.md §4](../mechanics/MAP.md#4-seeding)) or a commitment scheme — never client-side concealment.

### 1.2 Player-facing register: no martial language

The game is about damaging and healing others — being *with* them — and the player-facing vocabulary carries that.
The surfaces are **Map**, **Encounter**, and **Narrative**; the encounter shows **self** and **other**.
Damage wears down Health, Heal restores it; planets combust and return; nothing fights or wins.
Generated other-charts are named `Other N`, never `Adversary`.

**Encounter** is the shared unit, with two types: **relational** and **narrative**.
"Adversary" and "opponent" are internal names for the other chart (`MECHANICS.md`, code identifiers, this spec's internals).
They do not reach player prose: not the openings, the scenes, the primer, the help, or labels and summaries.
The mechanical terms the player sees are the actions Damage and Heal, the operational readouts Health and Fortune, and Light.
The underlying stats are **Damage, Healing, Health, and luck**.

**One plain word per term.**
The two actions and what a planet has left each have one plain word, and never a second:

| Word | Means |
|---|---|
| **Damage** | the action that wears down Health, and the stat behind it; also a house option taking Health |
| **Heal** | the action that restores Health; also a house option restoring Health |
| **Healing** | the stat behind Heal |
| **Health** | what a planet has left; a planet that runs out of Health combusts |

Damage and Heal are word families: damage, damages, damaged, damaging; heal, heals, healed, healing.
The action and its stat share a family rather than one exact word.

1. **One Health, with "max" and "full" allowed.**
   The bare word is what a planet has now ("Health 36/48" in the planet panel) and the stat where context makes that clear ("Moon's Health is strong by nature", "at half Health").
   "Max Health" names the stat where a line could be read either way, as in a house gain ("+12 max Health").
   "Full Health" means nothing has been taken.
   "Remaining Health" is not used.
2. **The same words in houses.**
   A house option that takes Health reads Damage ("Damage 24 on a chosen planet"), and one that restores it reads Heal ("Heal 24 on a chosen planet", "heal it in full").
3. **Combust.**
   A planet that runs out of Health combusts and goes dark.
4. **Color marks the term; capitals mark names.**
   In `TermText`, every form of the Damage family takes amber and every form of the Heal family violet, in any case, so the word in prose matches the button it names.
   Health takes the gold; aspect and combust take it in any case.
   Names are capitalized, on screen and in the references: the actions ("Choose Damage or Heal", "Heal does"), the stats ("fire its Damage", "water its Healing") and Health.
   Verb forms are lowercase ("intends to damage you", "a planet heals another", "healing the Other").
5. **Each word only in its game sense.**
   On screen, damage, heal and health appear only in the senses above, and a plain-English use that would clash is reworded.
   Press and ease are plain English, as in Venus's opening, "Pleasure, where tension finds ease", and the house guide's "Here you may seek ease, repair, or growth".
6. **Code names.**
   `affliction`, `testimony`, `resolve`, `tension` and the rest keep astrology's terms, and the screen uses the game's.
   Each code name maps to exactly one screen word.
7. **Astrology's own words.**
   Afflicted, testifies and testimony appear only in the codex, in the titles and traditional paragraphs of its Affliction and Testimony entries; their "in play" lines use the game's words.

Tension is not an amount on screen: nothing on screen gives it a number or compares it.
As plain English it may appear in prose, as in the Venus opening, "Pleasure, where tension finds ease".
The screen guides (`client/src/copy/guide.ts`) and help (`client/src/copy/help.ts`) teach in Damage, Heal and Health too.

**Casing.**
Named quantities are capitalized in prose — **Health, Fortune, Light** — the capital marking the term of art against the common noun.
Other substances, processes, and stats stay lowercase — tension, combustion, aspects, and luck in flowing text; the fortune roll is a process and stays lowercase.
Display labels — table headers, stat lines, the uppercase micro-type (SELF, OTHER) — take title or upper case as chrome styling, independent of prose casing.
Personification rides the capitalized form ("Fortune turns at the crossing").

On player surfaces the named terms render in **gold** (`--gold`) — accent color replaces bold, the game-vernacular form of emphasis, and gold is already the attention color (selection rings, card titles, the chart ring).
Gold marks terms of art only, never free emphasis; the wrapping is mechanical (`TermText`), keyed off the forms above, so copy stays plain strings.

---

## 2. The Screen Set

Listed roughly in the order a player encounters them.

| Screen          | Primary purpose                                                        | State                                   |
|-----------------|------------------------------------------------------------------------|-----------------------------------------|
| Title           | Entry point; Begin or Continue; the chart to look at                   | Built (§9)                              |
| Primer          | Framing at first arrival; the codex glossary from the settings menu    | Framing and glossary built (§9.6)       |
| Mint            | Birth-data input → chart computation → reveal ceremony                 | Built locally, no transaction (§5)      |
| Map             | Walk the Sephirot tree; one map per L1→L7 traversal                    | Built (§4)                              |
| Encounter       | Relational (symmetric) or narrative (asymmetric column)                    | Built (§3)                              |
| Inspection      | Planets inspected in place; the Prince artifact from the settings menu | Built (§7); earned layers open (#32)    |
| End of run      | The run's Light becomes a star                                         | Built (§6)                              |

Dev-only and auxiliary routes: `/__index` (navigation and reset during development), `/gallery` (the design gallery of components, palettes, and themes), `/token` (a random Prince artifact preview).
None is part of the shipped game's navigation (§8).

The `client/` prototype is where composition is decided; this document is where intent and constraints are kept.
Where the two diverge on a placement, a size, or a timing, the client is current and this document is stale.
Where they diverge on a rule stated here, that is a discrepancy to investigate and resolve, not a rule the client has quietly changed.

---

## 3. Encounter Screen

The primary surface.
Two distinct configurations — **relational** and **narrative** — sharing one constant: the player's chart on the left.

The two configurations are different layouts, not modes of one layout.
An earlier draft of this document framed them as a single morphing screen; that framing has been retired.
The screens are related by what they share (the player chart) and by their place in the run flow, not by being the same layout with different content.

### 3.1 Relational layout (symmetric)

The player's chart and the other's chart, side by side as equals, drawn in one visual language (§3.4).
There is no visual differentiation between yours and theirs beyond position.
The one exception: while the player's choice is waited on, the other's chart sits at reduced brightness ([STYLE.md §7](STYLE.md#7-motion-language)).
Nothing sits between them: no seam, no divider, no centre column.
The acting planet, its verb, and its magnitude are all drawn on the charts themselves (§3.5.1) and named once in the sentence (§3.7).
The chrome sits above and below the wheels rather than beside them, so the charts have the width.

Rejected: a dividing rule between the charts.
Two complete gold rings, two planet arrangements and two labels already state the separation, and a divider is the one kind of mark this world has no place for — it exists only to partition a screen, where every other mark is something the game is made of.

### 3.1.1 Wheel size

The wheels are sized from the viewport with no upper bound — bigger is more legible, and the limit should be the screen rather than a chosen maximum.
The chart is round and its box is square, so the box's corners are empty; the chrome above and below reaches into them rather than reserving bands of its own, and the charts keep the height too.
The border, the overlap, and the height budget the wheel is sized from are decided in `client/src/style/layout.css`, beside the values, with the reasoning as comments.

### 3.2 Narrative layout (asymmetric)

- **Left half:** the player's chart, drawn per [STYLE.md §11](STYLE.md#11-the-charts-visual-treatment).
- **Right half:** a column carrying the narrative encounter, top to bottom:
  - **Heading:** the house's coin in its fixed game ruler's colour, the house name, and its one-line gloss — the steady presence of the encounter.
  - **Prompt:** the scene's setting, which stays after commitment; the result shows on the chart, with no text of its own.
  - **Occupants:** one line naming the planets in the house and whether their dignity makes the terms better or worse; not shown when they leave the terms as they are, nor at an angle, where they change nothing.
  - **Options:** the single decision's options, each with its aside of Light expended and effects after occupant terms; an option that cannot be taken is shown disabled.
    A joy option's aside opens with the joy planet's name and "Joy", the name in the planet's colour while that planet is at full Health.
- **Bottom centre:** Light, the run's total, where it stands on every screen (§3.7).
  **Continue** appears in the row below it once the choice has landed; the scene leaves for the map when the player activates it.

The heading stays put while the player selects targets and the decision resolves.
The scene's setting and lines follow [SCENES.md](../writing/SCENES.md); the asides are worded in `client/src/copy/narrative.ts`.

### 3.3 Mobile portrait (deferred)

Mobile adaptation is deferred while desktop takes priority.
These layout sketches can inform later work without constraining desktop interactions.
Both layouts stack vertically.

- **Relational:** player's chart on top, the other's chart below.
  The chrome stays above both, so the turn and the encounter's rule are read before scrolling.
- **Narrative:** player's chart on top, then the heading, prompt, and options.

In both cases the vertical stacking preserves the semantic relationship between the chart and what it faces.
See [STYLE.md §13](STYLE.md#13-layout-and-viewport).

### 3.4 NPC opponents (relational)

Intended: the opponent's chart is a real player's chart (another minted Prince) pulled in as an NPC.
Relational encounters are single-player; the multiplayer dimension is purely as content source.
The prototype stands in with seeded charts computed from real ephemeris positions, named `Other N` ([MECHANICS.md §3](../mechanics/MECHANICS.md#3-chart-generation)).

This means:

- Both sides render with the same chart visual language.
  No special "boss" or "enemy" styling.
- No visual cue that a chart is "yours" vs "someone else's" — they are both charts.
- The narrative framing of *whose* chart it is and *why* you're facing them lives in encounter setup, not in visual differentiation; today that framing is the rule and the ruler named above the wheels (§3.7).

**Mirrored matchups.**
The opponent fields exactly the planets the player has unlocked — Moon vs Moon at the first encounter, two-vs-two next, up to seven-vs-seven (per [MECHANICS.md §11.1](../mechanics/MECHANICS.md#111-planet-unlock-schedule)).
The other's chart still has its own placements; only its *fielded* roster mirrors the player's tier, so the unfielded planets render as ghosts on the opponent side too.
This keeps early fights fair and legible — one planet read against one — and lets chart complexity grow symmetrically on both sides as the player ascends.
Earlier drafts used asymmetric matchups, a single-planet player against a full chart, as a read-the-complexity-from-outside tutorial; mirroring replaces that in favor of accessibility, subject to balance review during playtesting.

### 3.5 Visual climax

**Relational.**
The two charts resolve in sequence, the order the rules resolve them ([MECHANICS.md §6](../mechanics/MECHANICS.md#6-direct-resolution), [STYLE.md §7](STYLE.md#7-motion-language)): the player's chart lights up first — the other's announced action landing and propagating through its web — then, after a short pause, the other's chart resolves the player's action.
Activation propagates within each chart along that chart's own aspect lines; there is no line drawn between the two charts.
The connection between them is conceptual (your planet faces theirs this turn), not visual.

A turn's playback runs a little over two seconds with no propagation and half a second more for each propagation step, intentionally long enough to mask a Starknet transaction confirmation while preserving visual energy.
The per-motion durations live in `client/src/svg/timings.ts`.

**Narrative.**
During the **decision phase**, the player's chart is *gently active* — the house's joy planet, while at full Health ([ENCOUNTERS.md §4](../mechanics/ENCOUNTERS.md#4-the-joy-option)), carries a soft Field-layer halo so the player can see *why* the joy option is open.
On **resolution**, affected planets receive plain state-change flashes (Health restored or worn down, combust applied).
No propagation through aspect lines — propagation is specific to relational encounters.
The heading does not animate during resolution; it remains the steady framing presence.

### 3.5.1 The Health arc

Health is drawn as an arc around each planet, at **1 point = 2°**.
Max Health is a multiple of 12 ([MECHANICS.md §10](../mechanics/MECHANICS.md#10-combustion)).
A full circle represents a max Health of 180, the provisional per-planet maximum for future run upgrades.

- The **faint track** is the planet's max Health.
  Its length is proportional to max Health, so a resting chart shows which planets are sturdy without a number.
- The **bright span** is the planet's Health, what it can still absorb.
- The **combustion end is pinned at 6 o'clock**, and tension accumulates toward it, so the bright span shortens by its free end descending into the anchor and every planet dies at the same point on the dial.
- The **projected span** is the change the declared action would make to the boundary — amber for Damage, violet for Heal, ember when it would close the span ([STYLE.md §5](STYLE.md#5-color-rules)).
- A **combusted planet drops the arc.**
  All that is left of it is the spent track, which gauges a capacity the planet no longer has; the dimmed disc and glyph already say it is out.

Absolute rather than normalized.
A normalized arc reads as a fraction, which needs a complete-circle track to read against — and complete circles are the interaction ring's signal (§3.6).
It also flattens the resting chart, since every undamaged planet would look identical, and the chart is the character sheet and the NFT as well as the board.

**The projected span is focused only.**
It appears on the planet under consideration — hovered, focused, or inspected — and nowhere else.
A planet that cannot survive has its **whole remaining span** go ember, because the span clamps at max Health — so combustion reads as geometry rather than as a warned number, and the read is categorical (this one dies) rather than a comparison of lengths.

Rejected: the precommit's bite drawn on every live candidate at rest.
The magnitude does not depend on which planet catches it, so the resting menu and the focused preview were the same mark answering different questions — *what each planet would absorb*, against *what happens if I send this one* — and focusing read as six threats disappearing rather than as the question narrowing.
Keeping both at once, or separating them by opacity, was built and did not fix the misread.
The cost is that no danger read remains on the board at rest; which of your planets dies catching this is visible one planet at a time.

The arc replaced the earlier numeric badges, which showed numerators whose denominator lived in the panel; the arc is always on, on every live planet, because capacity is part of what the planet *is*.

### 3.6 Interaction grammar

The player's per-turn action in a relational encounter is choosing which of their planets acts, and with which verb (the opponent's planet and verb are system-selected and precommitted, per [MECHANICS.md §5](../mechanics/MECHANICS.md#5-action-and-valence)).
Desktop previews use hover or keyboard focus; one activation executes a fully specified action.
Mobile adaptation is deferred.

- **Activate a planet:** inspect.
  The chart highlights the planet's aspect web, narrows the defensive preview to that planet (below), and opens the inspect panel with its two actions.
  The inspected planet's ring goes steady.
- **Hover or focus an action (Damage / Heal):** preview the full turn and Light gain.
  Activate the action once to resolve the turn.
- **Activate a different planet:** switch inspection without committing.
- **Activate an opponent planet:** inspect the same information as an own planet.
  Opponent planets are not actable.
- **Hover or focus a planet:** preview without committing.
  While a planet is selected, its inspection stays pinned so the player can reach the action buttons.

There is one interaction ring per planet, not two.
It breathes while the planet is available and sits steady once hovered, focused, selected, or acting — selection is the invite answered, not a different ring.
Its colour is **mist** until a verb is determined for that planet, and the verb's colour then ([STYLE.md §5](STYLE.md#5-color-rules)); it never carries the planet's own hue, which the disc, glyph and halo already state three times over.
Rejected: separate invite and select rings at different radii.
They were already mutually exclusive — selecting clears the invite on every planet and suppresses hover — so the second radius bought nothing and spent room the arc needed.

**Previews show only what is determined.**
Verb-dependent information appears only while a verb is indicated by hover or focus; verb-free information is free everywhere.
The *defensive* read — the opponent's precommitted action — is verb-free, so it needs no verb indicated; it still needs a planet, and appears only on the one under consideration, propagation included (§3.5.1).
The sentence (§3.7) carries the part of it that is planet-free: which of the other's planets acts, with which verb, and for how much.
The *offensive* read (the effect on the opponent's chart) appears while the action is hovered or focused.
The preview clears when neither indicates it; pointer exit preserves a preview still supplied by keyboard focus.
Previews are exact — they model the full phase order of [MECHANICS.md §6](../mechanics/MECHANICS.md#6-direct-resolution), including preemption and the combustion propagation short-circuit (§9).

In narrative encounters, hover or focus an option to preview its determined effects.
An option without a requested target resolves on its first activation.
Activate an option that needs a target to enter targeting; repeating that activation keeps targeting active.
The encounter center mark invites eligible planets on the chart.
Hover or focus a planet to preview its exact consequence in the shared readout, then activate the planet once to resolve the choice.
The readout shows the actual effect amount, including clamped recovery, without a confirmation button.
Previewing another option leaves the selected targeting option unchanged; returning to the chart restores that option's preview.
Choosing another option replaces the selection; background click or Escape cancels targeting.
Outside targeting, planet activation remains safe inspection.
Only eligible targets invite selection; revival can select combusted planets without enabling them in relational encounters.
Determined effects project on the chart through the same resolver used at commit.
An option that cannot be taken remains visible, disabled.
An open guide disables nothing: selections, previews, and commitments all go through it, and its page follows the step the screen is on.

### 3.6.1 Study annotations (the inspect "i")

A newcomer with no astrology cannot form intent — choosing which planet to send presumes knowing what a planet connotes.
Study annotations are the opt-in foothold that closes this gap without imposing instruction on a fluent player (see [intent.md](../intent.md), "offer a foothold; never force a lesson").

A small **"i" in the top-right of the inspect panel** (`PlanetStatsPanel`) toggles study annotation.
The toggle is **sticky** across inspections and **commit-safe** — entering study mode never previews, advances, or commits a turn.
A player who never touches it sees the plain panel; the annotations exist only while study mode is on, so a fluent player carries no extra text.

With study **off**, the panel shows only **operational numbers** — what matters this turn:

- **Health** — what a planet has left ([MECHANICS.md §10](../mechanics/MECHANICS.md#10-combustion)), shown against its max Health: how much more the planet endures before it gives out.
  The arc shows a planet's Health.
  Max Health is the planet's base plus placement bonuses, shown directly.
- **Fortune %** — the fortune roll, `luck / 120` ([MECHANICS.md §7](../mechanics/MECHANICS.md#7-randomness)): the planet's odds of uncombusting at map openings, and the odds that each of its three necessity rolls adds nothing.
  Necessity applies independently to both charts at each relational encounter opening: each missed roll adds a sixth of the planet's max Health, to the player's carried tension and to the Other's fresh state.
  Each sweep shows the Health every fielded planet loses on its arc at once, holds, then settles them together into the resulting state.
  Wounded planets can combust at entry; fresh planets always survive it.
  Both charts show their opening sweep before the first action becomes available.
  If the player's entire roster combusts during the opening, both sweeps finish before the encounter advances without an action.
  Map openings show revival only; a new run begins with zero tension.
  These rolls settle before play; action resolution remains deterministic.
- **Damage / Heal** — the planet's Damage and Healing amounts, carried by the two action buttons.

Damage and Heal show their matching stat amounts directly.
Max Health is also shown directly; luck determines Fortune.

With study **on**, the box **drops open downward** (its top fixed) and the action buttons clear to make room for two things:

- **Symbolic gloss** — one evocative line naming what the planet is *about* (e.g. *"Mars — the drive to act, to cut, to assert"*), drawn from the planetary archetypes ([PLANETS.md](../writing/PLANETS.md)); it names the symbol plainly.
  Authored, never generated (`client/src/game/glossary.ts`).
- **Stat table** — rows for the four core stats, columns **Core · Placement · Total**.
  `Core` is the innate base; `Placement` bundles the sign-derived buffs (element, mode, sect); `Total` is the sum, tying back to the operational numbers above.
  Dignity is **not** here — it's a house-encounter input, not a stat used during relational turns; see [MECHANICS.md §10](../mechanics/MECHANICS.md#10-combustion).

Depth scales inversely with how often a thing is needed.
The table shows the numbers at a glance; the *concept* explanations — what Core or Placement each mean — sit one tap deeper (tap a column header), since a player needs them roughly once.
A basic explanation three taps deep is acceptable.

**Scope.**
Annotation covers the seven planets, where the blocked decision lives, and the inspected planet's aspects by name, each opening a gloss.
Signs and houses extend the same mechanism later.

**Relationship to inspection outside encounters (§7).**
Same teaching impulse, different moment: study annotations serve the player mid-encounter at the point of decision, while inspection on the title and map is the between-runs contemplative surface.
They share a register and the same panel.

### 3.6.2 The info card

One modal frame — full-viewport backdrop, bordered square stage, close button (`InfoCard`) — hosts standalone study content: the Prince artifact, the Astral Codex, the About text, planet introductions, and future tooltip or tutorial cards.
Content differs; the frame, entrance, and dismissal grammar (backdrop tap, ✕, or ESC) never do.
The primer keeps its own gated flow (§9.6) for now; whether it ever presents inside this frame is an open question.

A card opens in three contexts:

- **Summoned** — the player asks for it: **Inspect Prince**, the **Astral Codex**, and **About** from the settings menu (§9.5).
- **Queued** — gameplay earns it (`InfoCardContext`): a queued card presents on returning to the map, one at a time, never over a running encounter.
- **Encounter entry** — the planetary chorus presents after node entry is committed, before the encounter mounts.
  It reuses the planet introduction’s abstract composition with a complete curated passage and its author.
  Its opaque backdrop keeps the initialized chart concealed until the opening can play; the chart stays mounted and cannot be inspected while reading.
  Continue, backdrop, ✕, and ESC all reveal the committed encounter.
  Reloading an encounter shows a newly selected passage, even after a previous dismissal.
  Passage and dismissal state live only in the UI.

The first queued card is the **planet introduction**: crossing a Macrobian threshold ([MECHANICS.md §11.1](../mechanics/MECHANICS.md#111-planet-unlock-schedule)) queues the new planet's card — glyph, sign placement, dignity, role, stats, and the schedule line (the thresholds are deterministic, so the next unlock is shown — client honesty, §1.1).
The card opens a moment after the map appears, and travel waits until it has.
The Moon has no threshold to cross; its card presents at the end of the mint reveal instead (§5.2).
The introduction celebrates the **position, not a person**: no voice line, because planets stay ambient ([intent.md](../intent.md), Audience).

**Screen-help cards** — the corner "?" on each gameplay surface — run three beats: one sentence of purpose carrying the screen's stakes (the test: it survives with the title deleted); two-three sentences of goals and affordances in one breath; a slightly longer close holding only the concepts that change decisions.
Previews teach the numbers (§1.1); the card holds the frame the numbers sit in.
Copy lives in `client/src/copy/help.ts` and follows the §1.2 register and casing.
Each screen's **guide** (`client/src/copy/guide.ts`) opens by itself the first time a Prince meets that screen, a moment after the screen is seen bare, and waits for its `?` after that.
It walks the player through the screen: one page for each choice the screen waits on, following the player's clicks, with nothing shown where the only control is Continue or New Run.
It lasts until the player closes it or the screen changes.

### 3.7 Chrome

The encounter screen is allowed restrained, functional chrome where it does necessary work — what is happening this turn, what the run state is, what this encounter pays for, and how to leave.
The aesthetic remains *sparse and ethereal* ([intent.md](../intent.md)), but that is an aesthetic provocation, not a hard ban on UI text.
None of it is chart data, so it reads as chrome without becoming a HUD sitting over the wheels.

**What is fixed sits above the charts; what moves sits below.**
Above, under the instruction and between the SELF and OTHER labels: the rule, and under it the encounter's ruler, constant from the first turn to the last.
Below: the turn dots, Light, then the sentence naming the other's move — the things that change during play.

**Allowed:**

- **Light.**
  The run's accumulating score (per [MECHANICS.md §12](../mechanics/MECHANICS.md#12-scoring-light)), shown as a numeral.
  Light has no upper bound anywhere in the design, so it cannot be drawn as a fraction of anything without inventing one — and that would be the first dishonest number in the game.
  A numeral invents nothing: it has no denominator to imply and nothing to decode.
  It reads the same on every screen: centred at the bottom of the encounter, the house screen and the map, at one height, with the button row below it.
  While a verb is indicated for a previewed planet, the numeral carries the projected gain for that move in the verb's colour, computed by the same function that will award it — verb-dependent information, so it appears only once a verb is indicated (§3.6), and it shows `+0` plainly on a node the planet cannot score on.
  A pulse behind the digits, tinted by whichever planet is resolving, is the only feedback that Light moved during a resolution wave.

  Rejected: a bar for the current doubling.
  It measured a span of *log* rather than a fraction of any maximum, but a partial bar reads as progress toward a maximum whatever it measures, which is the misread it was built to avoid.
  On the NFT, final Light determines star radius and opacity; position is pseudorandom ([NFT.md](NFT.md), "The Star-Field").
- **Turn.**
  Position in the encounter's turn sequence, as a wordless row of dots above Light, one per turn: filled for turns taken, a ring for the turn being answered, faint for turns to come.
  Unlike Light this has a real length, the sequence's, so the dots state it exactly rather than inventing a ceiling.
  Once the encounter settles the filled dots are the turns actually taken, so an encounter that ends early leaves its unused turns faint.
  The final chart and Light total remain after resolution finishes, and **Continue** appears where the Other's move was named.
  The screen leaves for the map when the player activates it.

  Dots rather than a fraction: an encounter runs one to seven turns by map, enough that turns taken, the turn being answered and turns to come are worth telling apart, and the dots sit on a row of their own rather than beside type.
- **The sentence.**
  One line naming the turn's precommit — *"Their Jupiter damages for 24"* — *Their* in bone to say whose planet acts, the planet in its own colour, the verb in its valence.
  The board already says all three wordlessly: the acting planet is the only one on its chart wearing a ring, that ring's colour is the verb, and the bites on the player's candidates are the magnitude.
  The sentence is the caption that teaches those marks, and the colour split is what makes it one — the name matches the disc on the other chart, the verb matches the corona around it.
  A glyph is not a name, and the audience premise is a player with no astrology, so this is the only place the other's planet is named at all.
  It is the one piece of prose on the relational surface, kept deliberately against a direction that otherwise removed words until the board carried none.
  The sentence clears after the final animation; its space remains so the charts stay still during the pause before advancing.
- **The instruction.**
  One line naming the player's next step — *Choose a planet to respond*, then *Choose Damage or Heal* once a planet is selected.
  It sits top centre between the corner buttons, in bone, the same slot the map and narrative screens use for theirs.
  It shows on each run's first map only, and is absent while nothing waits on the player or the guide is open.
  Playtesters still found the game confusing with the invite rings alone, so the step is named outright.
- **The rule and the ruler.**
  One line stating how you gain Light here (*Gain Light from healing the Other*), above the wheels between the SELF and OTHER labels: the rule in the ruler's colour, and Light in the gold the named terms share.
  Under it, in the corner between the wheels, the encounter's ruler ([MECHANICS.md §11](../mechanics/MECHANICS.md#11-encounter--map--run-flow)), named in its own colour — the colour its node had on the map.
  One rule line per ruler lives in `client/src/copy/encounter-openings.ts`.
  The number's meaning changes per node, so the rule is stated for the whole encounter, in every state, rather than discovered, unchanged as turns and acting planets change, from entry through resolution.

**Out:**

- Section titles ("ENCOUNTER", "MAP") on the screens themselves — the player knows where they are.
- The wordmark "SPACE PRINCE" inside the encounter — it lives on the title screen.
- Blockbuster game-UI flourishes, such as "+3 PERMISSION" or "Level Up!".
  The arc around each planet is its Health, drawn in the game's own register: its track is the planet's max Health, which the game already has ([MECHANICS.md §10](../mechanics/MECHANICS.md#10-combustion)).
  Light, which has no ceiling to fill against, is a numeral rather than any kind of bar.
- Always-visible logs of past turns (those are dev-only).
- Run-management affordances inside an active run.
  There is no in-game "abandon" or "new run" while a run is in progress; runs continue until they end regardless of session breaks, and **New Run** appears on the map only once the run is over (§6).

### 3.8 Mode and scene transitions

Transitions between major surfaces fade through the Void canvas as the tint shifts to the next surface's planet ([STYLE.md §5](STYLE.md#5-color-rules)).
Arriving is slower than leaving; a run's end is slower still, and on a combust-out it matches the combust motion's weight.
The durations live in `client/src/svg/timings.ts`.

### 3.9 Open questions

- How a **zero-effect ripple** should read.
  On a Damage turn a hard aspect inverts to Heal, and a target that has lost no Health has nothing to restore — so the arc draws nothing at all, and the player sees a lit aspect line with no consequence.
  The retired projection badge covered this by showing a violet zero.
- Accessibility (color-channel parallel signal) — [STYLE.md §14](STYLE.md#14-open-questions).
- What the encounter says about itself before, during, and after — the reading layer proposed in [#26](https://github.com/kronosapiens/SpacePrince/issues/26), now selected work under [#35](https://github.com/kronosapiens/SpacePrince/issues/35).

---

## 4. Map Screen

The second main surface.
Renders the Sephirot-pattern node graph from [MAP.md](../mechanics/MAP.md) against a Void canvas.

### 4.1 Layout

- **The diagram** sits beside the player's chart, with the breathing room [STYLE.md §10](STYLE.md#10-the-maps-visual-treatment) asks for, and a Roman numeral naming which map of the run this is.
- **The chart** is the same full-size, inspectable chart the layout keeps on every surface (§1), in its current state — combusts dimmed, Health on the arc (§3.5.1).
  The "chart is always present" principle made literal on this surface.
  At a map's first node the chart plays the opening's revival rolls before the map can be entered ([MECHANICS.md §11.3](../mechanics/MECHANICS.md#113-necessity-at-relational-openings-and-revival-at-map-openings)).
  After a crossing, the returning planets stay combusted until the new map has arrived, then play.
- **Unlock moments** land here as an interstitial: surfacing back from an encounter that crossed a Macrobian threshold (cumulative relational encounters 1, 2, 4, 8, 16, 32 — per [MECHANICS.md §11.1](../mechanics/MECHANICS.md#111-planet-unlock-schedule)) presents the new planet's introduction in the info card (§3.6.2); on dismissal the planet stands unghosted in its computed sign on the chart.
- **Light** stands at the bottom centre, where it stands on every screen (§3.7).
- **Continue** appears in the row below Light once a map other than the seventh is finished.
  The finished map stays until the player activates it; then the map fades out while the chart stays, and the next map fades in.
- **New Run** appears in that row once the run is over and its star's card has closed (§6).

### 4.2 Nodes

Two content types, distinguished by shape and fill.
Both share the same outer disc footprint so the diagram reads as one network of nodes; the *content inside* the disc tells you what kind of beat it is.

- **Relational node:** thin disc-ring outline plus a twelve-pointed star inside, filled with the color of the encounter's **ruler** (§4.3).
  The star extends slightly past the disc rim.
  Reads as *"another chart waits here, anchored by [planet]."*
- **Narrative node:** filled disc in the color of the house's fixed game ruler (§4.5).
  Reads as *"this is [planet]'s domain."*
  The house Roman numeral appears at the node center.

Each node's identifying planet supplies its color.
Narrative nodes use the house's fixed game ruler (§4.5).
Relational nodes use the encounter's ruler (§4.3): before the encounter starts, the ruler the node would have with the planets the player holds now; from then on, the ruler it started under.

Each node also has one of four **temporal states** relative to the player's current position.
Together with content type, the state determines what's rendered:

- **Current** — the player's standing position.
  Node radius stays the same as every other state — emphasis comes from a steady bone ring around the disc and a slightly heavier disc stroke.
  There is exactly one current node per map.
- **Eligible-next** — every node **one edge away** from current that the player hasn't already visited and isn't behind them in the topology.
  Includes forward-layer neighbors *and* same-layer (horizontal) siblings, so a "sidestep" along the current layer is allowed.
  Rendered with full content at full saturation.
  The eligible set surfaces a soft pulse on entry (the map-node arrival motion, `client/src/style/motion.css`).
  Backtracking is still impossible — once visited, a node is locked out, so a sidestep is a one-way street.
- **Traversed (past)** — nodes on the player's walk-path so far, excluding current.
  Full content at **full opacity** — the solid, committed past.
  What marks it as memory rather than action is stillness: no halo, no ring, no pulse.
- **Distant** — every other node.
  Full content — shape, glyph, ruler color — rendered at the faintest opacity tier.
  The road ahead is fully legible; it is simply not yet near.

The whole map renders its content from the start.
A map's fate is fixed the moment it is created (§4.3), so hiding rolled content behind a fog of war would misstate the player's actual knowledge — **the map visual reflects exactly what is knowable**.
This is the client-honesty rule (§1.1) applied to the map.
The one thing not fixed at creation is a relational encounter's ruler, and the map shows it as it stands: an unlock can change the color of a relational node ahead (§4.3).
The tiers grade *attention*, not information: meaning concentrates near the player while the distance stays faint but readable.

The progression from faint (distant) through translucent (eligible) to full saturation + ring (current), with the walked path solid behind the player, reads as the map becoming real as it is walked.

Hover or keyboard focus highlights an eligible node and its incoming route, and opens a card beside the node.
The card names the kind of encounter, then a relational encounter's ruler in the ruler's colour, or a narrative encounter's house and its gloss as the scene's heading gives them.
It wears the planet panel's card and type, and opens to the left of a left-pillar or centre node and to the right of a right-pillar node.
Activating the node pins the card, which gains an **Enter** button in the style of the panel's Damage and Heal.
Activating the pinned node again, the background, or Escape unpins it; activating another eligible node moves the pin.
While a card is pinned it stays where it is, and hover or focus elsewhere still highlights a node and its route.
Enter commits node entry and presents the planetary chorus.
The chorus selects independently from the encounter ruler’s YAML corpus, with repeats permitted: the other chart’s ruler for relational encounters, the house’s fixed ruler for narratives.
The full passage is ready immediately, and the player can read for as long as they wish.
Continue reveals the same initialized encounter, followed by its existing opening effects and first-time guide.
Even an encounter resolved by entry Necessity waits at the chorus before its opening plays and normal advancement resumes.
Travel goes through an open map guide, which ends with the map screen; while a card is pinned the guide turns to a page on that card.
The finished run's map remains noninteractive, without invitations to travel.

### 4.2.1 Determinism

A map's full visual state — topology, content per node, walk-path so far, and current position — is **deterministically derived from a single seed** and the walk; the colors of relational nodes also depend on the planets the player holds (§4.3).
Re-rendering the same seed always produces the same map and the same point along the walk.
This lets dev tooling reproduce exact map states for screen-iteration work, and it is what would make a run state shareable by URL ([#32](https://github.com/kronosapiens/SpacePrince/issues/32)).

### 4.3 Node generation

A map is determined the moment it is created, except for the rulers of its relational encounters:

- The **map seed** comes from a VRF request at map creation ([MAP.md §4](../mechanics/MAP.md#4-seeding)) — one call per map, never per node.
  The first map of a Prince's first run uses a fixed seed instead, so every Prince opens on the same map.
- The **topology** derives from the seed (per [MAP.md](../mechanics/MAP.md)).
- **Encounter content** (relational encounter, or narrative house) is rolled for every node at creation, each from its own RNG stream seeded on `(map seed, node id)`, so rolls are path-independent.
- A relational encounter's **ruler** is set when the encounter starts: the node's roll fixes an order of the seven planets, and the ruler is the first planet in that order the player holds ([MECHANICS.md §11.1](../mechanics/MECHANICS.md#111-planet-unlock-schedule)).
  Until then the map shows the ruler the node would have now, so an unlock can change a node ahead, and only ever to the newly unlocked planet.
  Once set, the ruler does not change on a later unlock.

Before a map exists, nothing about it is knowable; once it exists, everything is except the rulers ahead, which the map shows as they stand (§4.2).
An earlier draft rolled content lazily at the eligible frontier and hid distant nodes behind a fog of war.
Both were dropped: under a per-map VRF seed the fog reflected no real uncertainty, and the map visual should reflect the actual knowledge available.

**Roll parameters:**

- **Relational-to-narrative ratio:** **50/50**.
  Refine in playtesting — earlier drafts ran a φ:1 (62/38) relational-heavy split, but rebalanced to give narrative beats equal footing in a run.
- **House assignment** (for narrative nodes): **uniform random over the 12 houses**.
  A "no immediate repeat" rule and position-derived house assignment (upper layers = elevated houses, lower = grounded) are deferred until they earn their weight in playtesting.
- **Relational opponent assignment:** intended, a real other-player Prince per §3.4; in the prototype, a seeded chart whose Ascendant the encounter's ruler rules, found when the encounter starts ([MECHANICS.md §11.1](../mechanics/MECHANICS.md#111-planet-unlock-schedule)).

### 4.4 Mobile (deferred)

A future mobile layout could scale the map to width, allow vertical scrolling, and place the chart above it.
Existing responsive layouts remain while desktop interactions take priority.

### 4.5 House → ruler mapping (color rule)

The [house correspondence table](../writing/HOUSE_MATRIX.md#game-correspondences) records each house's **fixed game ruler**.
This presentation convention uses the traditional ruler of the sign assigned by house number: Aries for I, Taurus for II, and so on.
It gives every VI node Mercury's color, regardless of the natal sign occupying VI.

The fixed game ruler and joy assignment are both House attributes with different uses: the ruler supplies the color, while the joyful planet's current condition enables additional options.
The [houses reference](../mechanics/HOUSES.md#1-what-a-house-fixes) distinguishes both from occupants and the natal sign ruler.

### 4.6 Map ambient tint

The map takes the colour of the node the player stands on — its ruler, the planet the node itself is coloured by (§4.2) — so walking into an encounter continues the light rather than changing it ([STYLE.md §5](STYLE.md#5-color-rules)).

### 4.7 Open questions

- Whether traversed nodes need outcome inspection, and whether a narrative node should show its house's place at a glance — both under [#32](https://github.com/kronosapiens/SpacePrince/issues/32).

---

## 5. Mint Screen

The player's first irreversible act.
Three beats: input, confirmation, reveal.
Each is irreversible at its end.
The prototype runs the whole ceremony locally with no transaction; the Prince it casts lives in `localStorage`.

On first arrival the **framing** (§9.6) precedes input; the mint screen itself carries no explanatory copy beyond the line above the form.

### 5.1 Beats

**Input.**
The player enters birth date, time, and place (a city search, `CityPicker`).
The time field steps in 5-minute increments and coordinates are kept to 0.01°, the identity grid the onchain mint quantizes to ([CHART.md §11](../mechanics/CHART.md#11-identity-grid-and-chart-twins)).
The chart wheel stands beside the form, empty of planets: geometry waiting, not generating.

**Confirmation.**
Intended: a single explicit confirmation step — *"This position may only be recognized once."* — because wrong input is permanent identity.
The prototype casts on the **Cast Chart** button alone, since nothing is minted yet.

**Reveal.**
The staged Macrobian ceremony (§5.2).

### 5.2 The Reveal — staged Macrobian unfolding

After confirmation, the chart is computed (onchain per [CHART.md](../mechanics/CHART.md); locally in the prototype) and the seven planets paint in **one at a time, in Macrobian order**:

> Moon → Mercury → Venus → Sun → Mars → Jupiter → Saturn

Each planet appears at its computed sign placement, in its glyph and color, with a caption naming the placement and a row of glyph pips marking progress; the pacing lives in `client/src/svg/timings.ts`.
The ceremony is intentionally long enough to mask an onchain confirmation and to give the act its weight.
After all seven planets have appeared, the chart sits whole for a brief held moment.

This is the **only time** the player sees their full chart until cumulative relational encounter 32 (Saturn, the final unlock — [MECHANICS.md §11.1](../mechanics/MECHANICS.md#111-planet-unlock-schedule)).

The chart then **dims whole**: all seven planets recede to **ghost** (hairline outline, no color), the Moon included, and the planet-colored bands down the screen edge go dark and stay dark — past the reveal they only mark planets acting in an encounter.
After a beat, the Moon's **planet introduction** (§3.6.2) presents, and the Moon stands lit behind it in its computed sign.
It is the same card every later planet arrives through, so the first card earned in play is one the player has already seen.
Dismissing it leaves the chart in its starting state (per [NFT.md](NFT.md) and [MECHANICS.md §11.1](../mechanics/MECHANICS.md#111-planet-unlock-schedule)) and a single Continue into the first map.

Later unlocks arrive the same way, one card at a time *between encounters*, not in a single ceremony.
The mint is the only staged unfolding in the game.

### 5.3 NFT artifact

The NFT renders the player's chart at its current unlock state — Moon visible, the other six as ghosts from minute one.
The artifact evolves alongside in-game unlocks per [NFT.md](NFT.md).
There is no standing "preview" of the full chart in the artifact; a verification preview surface (e.g. for wallets) can be added later if needed.

### 5.4 Constraints

- *"Minting does not create identity; it recognizes it."*
  The reveal is recognition, not generation.
  Not a spinning loot box; closer to *"the chart was always going to be this one — you're just seeing it now."*
- Birth-data input must accommodate ambiguity (uncertain birth times, contested locations) without trivializing the act.

### 5.5 Open questions (onchain integration)

- **Date/time picker treatment.**
  The picker should reflect the identity grid — not "type any time" but "select your slot."
- **Location input.**
  City search exists; whether a coordinate picker joins it is open.
- **Failed mints.**
  Intended to be handled by the wallet's transaction UI (Cartridge Controller is the planned wallet); the game does not invent a custom error surface.
  If the mint transaction fails or is rejected, the player remains on the Mint screen and can retry through the wallet flow, and the reveal begins only after the onchain confirmation lands.

---

## 6. End of Run

A run ends when its seventh map is finished or when every fielded planet has combusted, and both endings close the same way.
The player leaves the final encounter with Continue, and the map returns with its final chart, further travel disabled.
A moment after the map is ready, the info card (§3.6.2) opens by itself over it, showing the Prince artifact as **Inspect Prince** does, without the star of the run that just ended, and the run's Light below the artwork.
If that encounter also unlocked a planet, the planet's introduction opens first.
A second after the card opens, the run's star fades in at its place with a thin ring around it, and the star bell sounds.
The star looks as every star does at rest; the ring is the only added mark, and it breathes until the player closes the card.
The card carries no other words.
Closing it early skips what has not yet played.
Once the card is closed, **New Run** fades in on the map.
Reloading a map whose run is already over shows **New Run** at once, with no card.
Starting again preserves the Prince's identity, relational encounter count, unlocks, and run records.

---

## 7. Chart Study Screen

There is no separate study screen.
Sitting with one's chart happens in place: the chart the layout keeps on the title and the map is inspectable there with the same grammar as relational encounters, and the Prince artifact opens from the settings menu as **Inspect Prince** (§3.6.2).

### 7.1 Entry and exit

- On the title or the map, activate a planet to inspect it; activate elsewhere, or the same planet again, to clear.
- **Inspect Prince** opens the artifact — chart, star-field, achievement marks — in the info card; backdrop, ✕, or ESC closes it.

### 7.2 Inspection grammar

Inspection supports the same previews as relational encounters (per §3.6):

- Activate a planet → its aspect lines highlight, the planet receives its inspection ring, and the stats panel opens with the study toggle (§3.6.1).
- Hover or keyboard focus → ambient preview, same surface.
- Click elsewhere → inspection clears.

There is no commit.
The point is to look at the web, not to act on it.

### 7.3 What's shown

The chart at full size, in its current state — combusts grayed, Health visible per the chart-rendering rules in [STYLE.md §11](STYLE.md#11-the-charts-visual-treatment); the title hides it, since nothing is at stake there.

### 7.4 Earned layers (deferred)

Annotation earned through play — propagated aspects brighter at rest, encountered houses marked, lifetime counts per planet — is deferred under [#32](https://github.com/kronosapiens/SpacePrince/issues/32).

### 7.5 Relationship to NFT

**Inspect Prince** renders the **same artifact** the NFT will (per [NFT.md](NFT.md)), from the same state.
Future annotations would be in-app overlays, not modifications to the canonical on-chain artifact.

---

## 8. Dev-Only Surfaces

The prototype carries tooling not intended for the shipped game's navigation: a dev console (`d` in the running client) with its tuner and page spawner, an `/__index` screen for navigation and reset, the `/gallery` of components and themes, and the `/token` artifact preview.
They ship in every build so that playtest builds can be driven; the console and its keys appear only once **Dev mode** is turned on in the settings menu, and nothing else in the game's own surfaces leads to them.

Dev surfaces are not the subject of this document beyond:

- They exist.
- They are visually separated from game UI so it's clear which is which.
- They do not constrain game-screen design — final-game chrome should not be designed around the assumption that dev panels will be present.

---

## 9. Title (Lobby)

A combined lobby surface — the player's entry point, and in the intended game also Prince selection for the rare player with multiple Princes.

### 9.1 Layout

- **The player's chart fills the left of the canvas** at full size, in its current unlock state (Moon visible early, ghosts for the rest), inspectable in place (§7).
  The chart is who they are; standing on the title is standing in front of yourself.
  A player with no Prince yet sees a sample chart instead, rerolled every few seconds or on a tap.
- **Wordmark "SPACE PRINCE"** beside it, with a one-line description of the game beneath.
  This is the only screen where the wordmark exists.
  On a phone, a note under Begin says the game is best played on a desktop.
- **One primary affordance:** **Begin** or **Continue** (see §9.2).
- **The settings menu** (the corner gear, present on every surface) holds audio controls, the **Astral Codex** glossary (§9.6), **Inspect Prince** (§7), **About**, a short account of the game (`client/src/copy/about.ts`), the **Dev mode** switch (§8), and the alpha's build commit.
  About ends with a link to the **Credits**, which list the work and translator of every chorus passage by author (`client/src/copy/credits.ts`).
  Always available, never demanded.

### 9.2 Begin — state-dependent

The affordance's meaning depends on game state:

- **If a run is in progress** (the run has not ended), the button reads **Continue** — drops the player back at the Map (their last surface in that run).
- **If no run is in progress** (the previous run ended, or no run has begun), the button reads **Begin** — generates a fresh starting map and begins.

The world tells the player which they did, by where they land.

Active runs must be completed.
There is no abandon-run affordance — see §3.7.

### 9.3 Prince selection

Intended: for players with multiple Princes, a small **dropdown** lets them switch the lobby's chart between their Princes, hidden when there is only one.
The prototype holds a single local Prince, so there is nothing to select yet.

### 9.4 First arrival (no Prince yet)

A new player landing here without a minted Prince sees the title with a sample chart and **Begin**.
Begin does not go straight to birth-data input.
It first presents the **framing** (§9.6) — a few lines of intent and stakes — from which the player proceeds into Mint (§5).
This is the game's one mandatory beat of explanation, and it is deliberately short; the long-form codex stays opt-in.

The archived [v1 onboarding](../archive/v1/ONBOARD.md) opened instead on a bare line — *"A position has not yet been recognized."* — with a single **Recognize a Position** affordance; its ten-minute arc described an earlier game, but the recognition tone survives in the mint's constraints (§5.4).

### 9.5 Settings, account, wallet

Account, wallet, and configuration management are **not** intended as in-game surfaces: they would live in the **Cartridge Controller** web wallet's config modal once the game is onchain.
The prototype's settings menu holds only what the local game needs — audio, the codex, inspection, the About text, and the Dev mode switch.

### 9.6 Primer — the framing and the codex

The game's explanatory copy surfaces in two places, by length:

- **The framing** — the short intent-and-stakes beat: six brief paragraphs in `client/src/copy/primer.ts`.
  Shown **once**, at first arrival, between the Title (§9.4) and Mint (§5).
  It says what the player is (a cosmic entity travelling the universe gathering Light) and what they will do: meet others, whose planets act and whose own planets answer.
  It names Light and none of the actions or stats; Damage, Heal and Health are taught in play.
  It says what Light is: generated by answering according to the circumstance, and becoming a star at a journey's end.
  It previews only enough to intrigue and orient, and stays short enough that **`Continue`** remains above the fold at 800px tall.
  "Clicking past" the framing *is* choosing to begin — the gesture leads into the mint, not around it.
- **The codex** — the explicit account of the game's terms.
  Today it is the **Astral Codex**, a glossary of every term of art the player meets (`client/src/copy/codex.ts`), opened from the settings menu on any surface.
  **Opt-in, never gated.**
  The long-form account of astrology and the game drafted in [PRIMER.md](../writing/PRIMER.md) — usable as a standalone explainer outside the game — is not in the client, nor is the framing's planned *"New to astrology? Read on →"* affordance into it.

**Returning players never see the framing.**
A player who already has a Prince enters through Begin (§9.2, continue or new run) and bypasses it entirely; the codex stays available for whoever wants it.
This is *front-load intent, not information* made literal ([intent.md](../intent.md), Audience): the short thing is unavoidable, the long thing is summoned.

---

## 10. Navigation

The play loop alternates between Map and Encounter, generating a new map after each non-final L7 completion.
When a run ends, the final chart and map remain visible; the run's star arrives in the artifact over them, and New Run follows (§6).
On first arrival the framing (§9.6) precedes Mint.
The codex and inspection are reachable from the settings menu on every surface.

### Routing and identity

The game runs at **two routes**: `/` (the Title/lobby) and `/play`; `/__index`, `/gallery`, and `/token` are development and auxiliary routes (§8).
Mint, Map, and Encounter share a single **state-derived surface** at `/play`: the screen shown is a pure function of the active run, not the URL (`PlaySurface`).
Map and Encounter follow run state; a finished run stays on the map, and only `/` ↔ `/play` is a route change.
This removes the URL-vs-state mismatch a screen-per-route design invites, makes refresh-during-play resume correctly, and lets the chart persist across surfaces instead of remounting per route.

**Identity lives in the URL; the screen does not.**
The URL identifies *which Prince* is in play — the NFT — never which screen.
This mirrors how Loot Survivor's `?id=` points at a game session, with one structural difference: our NFT is the **Prince** (a persistent character), and runs are *nested* play-throughs whose record (the star-field) accumulates inside it — so a run is never its own URL or token, the way an independent session-NFT is.
Onchain, `/play` gains a `?prince=0x…` param resolved against chain; the surface layer is unchanged, because it is already a function of `(prince, run)`.
The local prototype holds a single Prince in `localStorage`, so no param is needed yet.

Final-game navigation is otherwise implicit — the world advances you through surfaces — with a small persistent way back to higher-level surfaces from any point.

Forbidden:

- Hamburger menus.
- Tab strips that expose all screens at once.
- Breadcrumbs.

The world does not need a wayfinding overlay.
The player knows where they are because the screen tells them by being itself.

---

## 11. Relationship to Other Specs

- [STYLE.md](STYLE.md) — the visual vocabulary and its rules.
  This document specifies *which surfaces exist* and what they are for; STYLE.md specifies *what they are drawn with*.
- [MUSIC.md](MUSIC.md) — what each surface sounds like.
- [intent.md](../intent.md) — the audience, the felt qualities, and the influences each screen should serve.
- [MAP.md](../mechanics/MAP.md) — map topology (rendered on the Map screen).
- [CHART.md](../mechanics/CHART.md) — chart computation (rendered on the Encounter screen and at inspection).
- [HOUSES.md](../mechanics/HOUSES.md) — what each house fixes and what the chart and run supply.
- [ENCOUNTERS.md](../mechanics/ENCOUNTERS.md) — the house encounter's options, eligibility, and resolution.
- [MECHANICS.md](../mechanics/MECHANICS.md) — relational resolution.
- [NFT.md](NFT.md) — the on-chain SVG chart artifact (what Inspect Prince renders).
- [PLANETS.md](../writing/PLANETS.md) — the planetary archetypes the study glosses and introductions draw on.
