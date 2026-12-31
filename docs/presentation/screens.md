# Space Prince — Screens

*The set of surfaces a player passes through, and the rules that hold them together.*

The chart is the player's anchor.
Most of the game happens on the encounter screen, in one of two configurations that share the player's chart.
Outside the encounter, the player navigates a small number of supporting surfaces.

This document holds the screen architecture: which screens exist, what each one does, and the rules that hold them together.
It records intent and constraints, not composition.
Where a surface puts things, how large, how far apart, and how fast is decided in the running client, and each value lives beside the code that uses it (`client/src/style/layout.css` and the token files named in `CLAUDE.md`).
Visual vocabulary lives in [style.md](style.md).
The experience the surfaces serve is described in [intent.md](../intent.md).
Mechanical resolution lives in [mechanics.md](../mechanics/mechanics.md) for relational encounters and [encounters.md](../mechanics/encounters.md) for narrative encounters.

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
  The map shows each encounter type from the start.
  The player can inspect the Other's chart once the arrival draw has selected it.
- **Ceremonial pacing is not hiding.**
  The mint reveal dramatizes the arrival of knowledge; it withholds nothing from a choice.
  The rule bites only where the player is asked to *decide*.

When a design genuinely needs hidden information, it must be hidden onchain — entropy that doesn't exist yet (the per-map VRF request, [map.md §4](../mechanics/map.md#4-seeding)) or a commitment scheme — never client-side concealment.

### 1.2 Player-facing register: no martial language

The game is about damaging and healing others — being *with* them — and the player-facing vocabulary carries that.
The surfaces are **Map**, **Encounter**, and **Narrative**; the encounter shows **self** and **other**.
Damage wears down Health and Heal restores it.
Planets go dark and return.
Generated other-charts are named `Other N`, never `Adversary`.

**Encounter** is the shared unit, with two types: **relational** and **narrative**.
"Adversary" and "opponent" are internal names for the other chart (`mechanics.md`, code identifiers, this spec's internals).
They do not reach player prose: not the openings, the scenes, the primer, the help, or labels and summaries.
The four stats are **Healing, Damage, Stamina, and Fortune**.

**One plain word per term.**

| Word | Means |
|---|---|
| **Damage** | the action that wears down Health, and the stat behind it |
| **Heal** | the action that restores Health |
| **Healing** | the stat behind Heal |
| **Health** | what a planet has left |
| **Stamina** | a planet’s maximum Health |

Damage and Heal are word families: damage, damages, damaged, damaging; heal, heals, healed, healing.
The action and its stat share a family rather than one exact word.

1. **Health and Stamina.**
   The planet panel shows current Health in the upper right and Stamina among the four stats.
   At full Health the two are equal.
2. **The same words in houses.**
   A response distinguishes paying or regaining Health from changing Stamina.
   Gaining Stamina adds empty capacity.
   Healing increases the strength of a planet’s Heal action.
3. **Zero Health.**
   A planet at zero Health goes dark and cannot act in a relational encounter.
   It can still participate in house exchanges.
4. **Glyphs mark stats and capitals mark names.**
   In `TermText`, Healing, Damage, Stamina and Fortune carry their [elemental glyphs](style.md#elemental-glyphs).
   Other forms of damage and heal take their action button's color.
   Names are capitalized, on screen and in the references: the actions ("Choose Damage or Heal", "Heal does"), the stats ("fire its Damage", "water its Healing") and Health.
   Verb forms are lowercase ("intends to damage you", "a planet heals another", "healing the Other").
5. **Each word only in its game sense.**
   On screen, damage, heal and health appear only in the senses above, and a plain-English use that would clash is reworded.
   Press and ease are plain English, as in Venus’s opening, “Pleasure, where tension finds ease”.
6. **Code names.**
   `affliction`, `testimony`, `resolve`, `tension` and the rest keep astrology's terms, and the screen uses the game's.
   Each code name maps to exactly one screen word.
7. **Astrology's own words.**
   Afflicted, testifies and testimony appear only in the codex, in the titles and traditional paragraphs of its Affliction and Testimony entries; their "in play" lines use the game's words.

Tension is not an amount on screen: nothing on screen gives it a number or compares it.
As plain English it may appear in prose, as in the Venus opening, "Pleasure, where tension finds ease".
The [screen guides and chart help](../../client/src/copy/exposition.ts) also use Damage, Heal and Health.

**Casing.**
Named quantities are capitalized in prose — **Health, Stamina, Fortune, Light** — the capital marking the term of art against the common noun.
Tension and aspects stay lowercase in flowing text.
Display labels — table headers, stat lines, the uppercase micro-type (SELF, OTHER) — take title or upper case as chrome styling, independent of prose casing.

`TermText` supplies the glyphs and colors, so copy stays plain text.
Health appears in silver and Light in pale gold.
The word “aspect” takes the surrounding text color.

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
The one exception: while the player's choice is waited on, the other's chart sits at reduced brightness ([style.md §7](style.md#7-motion-language)).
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

The player’s chart occupies the left half.
The right column shows the coin in the house ruler’s colour, the house name and gloss, and the [scene](../writing/scenes.md).
Below the scene, the prompt names the next step and the selected planets.

On arrival the game [draws up to two eligible responses](../mechanics/encounters.md#1-choosing-an-exchange) without replacement from the house’s six offers.
It weights the draw by the combined dignity of the house’s revealed occupants, including dark planets.

Each response has a short line above its [terms](../../client/src/copy/exchanges.ts).
Stat and Health changes show the signed amount and glyph in the same color, with the name available on hover and to screen readers.
If the house’s Joy planet is revealed and at full Health, it can open an extra [Joy response](../mechanics/encounters.md#4-joy) bearing its name.
A response that costs more Light than the player has stays visible and disabled.
Some responses read “No change” beneath the line.
The screen supplies **Leave** only if neither the draw nor Joy yields a response.

Light sits above **Continue** at the bottom centre (§3.7).
Continue commits one choice.
The chart shows the result before returning to the map.

### 3.3 Mobile portrait (deferred)

Mobile adaptation is deferred while desktop takes priority.
These layout sketches can inform later work without constraining desktop interactions.
Both layouts stack vertically.

- **Relational:** player's chart on top, the other's chart below.
  The chrome stays above both, so the turn and the encounter's rule are read before scrolling.
- **Narrative:** player's chart on top, then the heading, prompt, and options.

In both cases the vertical stacking preserves the semantic relationship between the chart and what it faces.
See [style.md §13](style.md#13-layout-and-viewport).

### 3.4 NPC opponents (relational)

Intended: the opponent's chart is a real player's chart (another minted Prince) pulled in as an NPC.
Relational encounters are single-player; the multiplayer dimension is purely as content source.
The prototype stands in with seeded charts computed from real ephemeris positions, named `Other N` ([mechanics.md §3](../mechanics/mechanics.md#3-chart-generation)).

This means:

- Both sides render with the same chart visual language.
  No special "boss" or "enemy" styling.
- No visual cue that a chart is "yours" vs "someone else's" — they are both charts.
- The narrative framing of *whose* chart it is and *why* you're facing them lives in encounter setup, not in visual differentiation; today that framing is the rule and the ruler named above the wheels (§3.7).

**Mirrored matchups.**
The opponent fields exactly the planets the player has revealed — Moon vs Moon at the first encounter, two-vs-two next, up to seven-vs-seven (per [mechanics.md §11.1](../mechanics/mechanics.md#111-planet-reveal-schedule)).
The other's chart still has its own placements; only its *fielded* roster mirrors the player's tier, so the unfielded planets render as ghosts on the opponent side too.
This keeps early fights fair and legible — one planet read against one — and lets chart complexity grow symmetrically on both sides as the player ascends.
Earlier drafts used asymmetric matchups, a single-planet player against a full chart, as a read-the-complexity-from-outside tutorial; mirroring replaces that in favor of accessibility, subject to balance review during playtesting.

### 3.5 Visual climax

**Relational.**
The player's chart lights up first as the Other's announced action lands ([mechanics.md §6](../mechanics/mechanics.md#6-direct-resolution), [style.md §7](style.md#7-motion-language)).
If the player's planet stays lit, the reply lands on the Other's chart after a short pause.
On either chart, a direct hit that takes its target to zero Health ends with the combustion ripple.
Propagation follows the lines within each chart.
The acting planets face each other without a line connecting the two charts.

A turn's playback runs a little over two seconds with no propagation and half a second more for each propagation step, intentionally long enough to mask a Starknet transaction confirmation while preserving visual energy.
The per-motion durations live in `client/src/svg/timings.ts`.

**Narrative.**
The chart previews changes to Health and Stamina, and the planet panel shows how much each value would change.
If the choice would leave every revealed planet dark, a warning under the prompt says the run will end.
After confirmation the terms stay visible while affected planets flash and any planet going dark plays its combustion effect.
House effects do not travel along aspects.

### 3.5.1 The Health arc

Health is drawn as an arc around each planet, at **1 point = 2°**.
Stamina is a multiple of 12 ([mechanics.md §10](../mechanics/mechanics.md#10-health-and-recovery)).
A full circle represents 180 points.

- The **faint track** shows the planet’s Stamina, so a resting chart shows which planets are sturdy without a number.
- The **silver span** is the planet's Health, what it can still absorb.
- The **combustion end is pinned at 6 o'clock**, and tension accumulates toward it, so the bright span shortens by its free end descending into the anchor and every planet dies at the same point on the dial.
- The **projected span** shows the change the declared action would make to the boundary — Fire for Damage and Water for Heal.
  A span that would close turns ember with a dot at the anchor ([style.md §5](style.md#5-color-rules)).
- A **combusted planet drops the arc.**
  All that is left of it is the spent track, which gauges a capacity the planet no longer has; the dimmed disc and glyph already say it is out.

Absolute rather than normalized.
A normalized arc reads as a fraction, which needs a complete-circle track to read against — and complete circles are the interaction ring's signal (§3.6).
It also flattens the resting chart, since every undamaged planet would look identical, and the chart is the character sheet and the NFT as well as the board.

**The relational preview follows focus.**
It appears on the planet under consideration — hovered, focused, or inspected — and nowhere else.
A planet that cannot survive has its **whole remaining span** go ember.

Rejected: the precommit's bite drawn on every live candidate at rest.
The magnitude does not depend on which planet catches it, so the resting menu and the focused preview were the same mark answering different questions — *what each planet would absorb*, against *what happens if I send this one* — and focusing read as six threats disappearing rather than as the question narrowing.
Keeping both at once, or separating them by opacity, was built and did not fix the misread.
The cost is that no danger read remains on the board at rest; which of your planets dies catching this is visible one planet at a time.

The arc replaced the earlier numeric badges, which showed numerators whose denominator lived in the panel; the arc is always on, on every live planet, because capacity is part of what the planet *is*.

### 3.6 Interaction grammar

The player's per-turn action in a relational encounter is choosing which of their planets acts, and with which verb (the opponent's planet and verb are system-selected and precommitted, per [mechanics.md §5](../mechanics/mechanics.md#5-action-and-valence)).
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
Its colour is **mist** until a verb is determined for that planet, and the verb's colour then ([style.md §5](style.md#5-color-rules)); it never carries the planet's own hue, which the disc, glyph and halo already state three times over.
Rejected: separate invite and select rings at different radii.
They were already mutually exclusive — selecting clears the invite on every planet and suppresses hover — so the second radius bought nothing and spent room the arc needed.

**Previews show only what is determined.**
Verb-dependent information appears only while a verb is indicated by hover or focus; verb-free information is free everywhere.
The *defensive* read — the opponent's precommitted action — is verb-free, so it needs no verb indicated; it still needs a planet, and appears only on the one under consideration, propagation included (§3.5.1).
The sentence (§3.7) carries the part of it that is planet-free: which of the other's planets acts, with which verb, and for how much.
The *offensive* read (the effect on the opponent's chart) appears while the action is hovered or focused.
The preview clears when neither indicates it; pointer exit preserves a preview still supplied by keyboard focus.
Previews follow the same [resolution order](../mechanics/mechanics.md#6-direct-resolution) and [propagation rules](../mechanics/mechanics.md#9-aspects-and-propagation) as the committed turn.

In a house, choose a response and follow its prompt.
A response can require zero, one or two distinct planets.
For a lesson in III, choose the student first, then a teacher with more of the chosen stat.
Only eligible planets invite selection.
The terms show the benefit first, followed by the recipient and any cost.
The prompt tells the player whom to choose first when one planet pays for another.
The completed preview gives the exact Health restored or sacrificed.
The preview and commitment use the same resolver.
Select the second planet again to change it, or the first to clear both.
Changing the response clears the selected planets.
A background click or Escape cancels the choice.
The narrative guide highlights the responses, then any eligible planets, then Continue.
The player can keep interacting while reading the guide.
With the guide open, Escape closes it first.
The choice remains editable until the player presses Continue.

### 3.6.1 Planet panel and study annotations

A newcomer with no astrology cannot form intent — choosing which planet to send presumes knowing what a planet connotes.
Study annotations are the opt-in foothold that closes this gap without imposing instruction on a fluent player (see [intent.md](../intent.md), "offer a foothold; never force a lesson").

The planet panel shows the planet’s name and epithet beside its current [Health](../mechanics/mechanics.md#10-health-and-recovery).
The silver Health glyph and number stay in the header across inspections, previews and action choices.

The compact panel shows a row of [elemental glyphs](style.md#elemental-glyphs) and values for **Healing, Damage, Stamina and Fortune**.
The values include placement bonuses and gains from the run.
In houses and at the Crossing, each gain or loss appears in smaller type beside the current value, such as **48 +24** for a gain of 24 Stamina.
The Crossing lists the four stat trades in the same order as the glyphs.

In a relational encounter, the **Heal** and **Damage** buttons appear beneath the row when the player selects a planet that can act.
On a [fortunate planet](../mechanics/mechanics.md#113-fortune), a smaller pale yellow **+12** follows each of the Healing and Damage values.
The buttons show the resulting totals.
For example, Healing of 24 with a +12 bonus gives **Heal 36**.

The planet’s name and disclosure triangle toggle study mode.
The setting persists across inspections.
Opening the table leaves the turn untouched.
The panel expands downward, replacing the glyph row and buttons with the planet’s description and stat table.

- **Symbolic gloss** — one evocative line naming what the planet is *about* (e.g. *"Mars — the drive to act, to cut, to assert"*), drawn from the planetary archetypes ([planets.md](../writing/planets.md)); it names the symbol plainly.
  The [planet descriptions](../../client/src/copy/exposition.ts) are written individually.
- **Stat table** — rows follow the order of the glyphs.
  Each stat keeps its glyph when selected.
  **Base** shows innate values, **Place** shows placement bonuses and **Total** shows the effective value.
  **Run** shows changes from houses and Crossings on the player’s chart and bonuses for the current map on the Other’s chart.
  The column stays visible, with blank cells for unchanged stats.
  The **Fortune** column shows temporary Healing and Damage bonuses during relational encounters.
  Dignity affects the house draw (§3.2) and has no row in the stat table.

Selecting a stat name explains what the stat does.
The **Base**, **Place** and **Run** headings explain the columns.
Select a number to learn where that part of the stat comes from.
For Venus in Leo, **Stamina** explains maximum Health, **48** under Base describes Venus’s natural strength, and **12** under Place explains the contribution of a Fixed sign.
Run values explain gains and losses or the Other’s map bonus, and Fortune values explain the temporary bonus.
Blank cells and **Total** are plain text.

Explanations share the space beneath the table so the panel stays still as the player switches topics.
The current topic appears as plain text.
Select the planet’s epithet to restore its description.
The natal reading in **Inspect Chart** (§7) uses the same table with just Base, Place and Total.

### 3.6.2 The info card

The shared [info card](../../client/src/components/InfoCard.tsx) displays the Prince artwork, chart readings, the Astral Codex, About and planet introductions.
The frame fits the content, with a full-screen backdrop and a close button.
Tap the backdrop, select ✕ or press Escape to dismiss the top card.
The primer keeps its own gated flow (§9.6) for now; whether it ever presents inside this frame is an open question.

A card opens in three contexts:

- **Summoned** — the player chooses **Inspect Chart**, **Astral Codex** or **About** from the settings menu (§9.1).
- **Queued** — gameplay earns it (`InfoCardContext`): a queued card presents on returning to the map, one at a time, never over a running encounter.
- **Encounter entry** — when enabled, the planetary chorus appears after node entry is committed, before the encounter mounts.
  It defaults to off in production and on in development and tests.
  It reuses the planet introduction’s abstract composition with a complete curated passage and its author.
  Its opaque backdrop keeps the initialized chart concealed until the opening can play; the chart stays mounted and cannot be inspected while reading.
  Continue, backdrop, ✕, and ESC all reveal the committed encounter.
  Reloading an encounter shows a newly selected passage, even after a previous dismissal.
  Passage and dismissal state live only in the UI.

Crossing a [planet reveal threshold](../mechanics/mechanics.md#111-planet-reveal-schedule) queues the **planet introduction** with its illustration, name, sign, epithet and [placement reading](../../client/src/copy/planets.ts).
The card opens a moment after the map appears, and travel waits until it has.
The Moon has no threshold to cross; its card presents at the end of the mint reveal instead (§5.2).
The introduction celebrates the **position, not a person**: no voice line, because planets stay ambient ([intent.md](../intent.md), Audience).

**Screen-help cards** — the corner "?" on each gameplay surface — run three beats: one sentence of purpose carrying the screen's stakes (the test: it survives with the title deleted); two-three sentences of goals and affordances in one breath; a slightly longer close holding only the concepts that change decisions.
Previews teach the numbers (§1.1); the card holds the frame the numbers sit in.
[Chart help](../../client/src/copy/exposition.ts) (`SCREEN_HELP`) follows the §1.2 register and casing.
Each screen's **guide** (`client/src/copy/exposition.ts`) opens by itself the first time a Prince meets that screen, a moment after the screen is seen bare, and waits for its `?` after that.
It follows the player’s clicks through each choice, including confirmation in a house (§3.6).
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
  The run's accumulating score (per [mechanics.md §12](../mechanics/mechanics.md#12-scoring-light)), shown as a numeral.
  Light has no upper bound anywhere in the design, so it cannot be drawn as a fraction of anything without inventing one — and that would be the first dishonest number in the game.
  A numeral invents nothing: it has no denominator to imply and nothing to decode.
  It reads the same on every screen: centred at the bottom of the encounter, the house screen and the map, at one height, with the button row below it.
  When the player indicates an action (§3.6), a single projected gain appears beside the total in the same pale gold.
  The preview uses the turn's scorer to add all qualifying effects and shows `+0` if none score.
  When the last effect lands on the Other, a positive award updates the total once and pulses in the ruler's colour.

  Rejected: a bar for the current doubling.
  It measured a span of *log* rather than a fraction of any maximum, but a partial bar reads as progress toward a maximum whatever it measures, which is the misread it was built to avoid.
  On the NFT, final Light determines star radius and opacity; position is pseudorandom ([nft.md](nft.md), "The Star-Field").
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
  One line above the wheels between the SELF and OTHER labels states how you gain Light here, for example *Gain Light from healing the other*.
  The rule takes the ruler's colour and Light appears in pale gold.
  Under it, in the corner between the wheels, the encounter's ruler ([mechanics.md §11](../mechanics/mechanics.md#11-encounter--map--run-flow)), named in the colour its node takes on the map.
  `ENCOUNTER_RULES` in [interface.ts](../../client/src/copy/interface.ts) holds one rule line per ruler.
  The number's meaning changes per node, so the rule is stated for the whole encounter, in every state, rather than discovered, unchanged as turns and acting planets change, from entry through resolution.

**Out:**

- Section titles ("ENCOUNTER", "MAP") on the screens themselves — the player knows where they are.
- The wordmark "SPACE PRINCE" inside the encounter — it lives on the title screen.
- Blockbuster game-UI flourishes, such as "+3 PERMISSION" or "Level Up!".
  The arc around each planet shows its Health against its Stamina (§3.5.1).
  Light, which has no ceiling to fill against, is a numeral rather than any kind of bar.
- Always-visible logs of past turns (those are dev-only).
- Run-management controls inside an active run.
  Runs continue across sessions until they end (§6).

### 3.8 Mode and scene transitions

Transitions between major surfaces fade through the Void canvas as the tint shifts to the next surface's planet ([style.md §5](style.md#5-color-rules)).
Arriving is slower than leaving; a run's end is slower still, and on a combust-out it matches the combust motion's weight.
The durations live in `client/src/svg/timings.ts`.

### 3.9 Open questions

- How a **zero-effect ripple** should read.
  On a Damage turn a hard aspect inverts to Heal, and a target that has lost no Health has nothing to restore — so the arc draws nothing at all, and the player sees a lit aspect line with no consequence.
  The retired projection badge covered this by showing a violet zero.
- Accessibility (color-channel parallel signal) — [style.md §14](style.md#14-open-questions).
- What the encounter says about itself before, during, and after — the reading layer proposed in [#26](https://github.com/kronosapiens/SpacePrince/issues/26), now selected work under [#35](https://github.com/kronosapiens/SpacePrince/issues/35).

---

## 4. Map Screen

The second main surface.
Renders the Sephirot-pattern node graph from [map.md](../mechanics/map.md) against a Void canvas.

### 4.1 Layout

- **The diagram** sits beside the player's chart, with the breathing room [style.md §10](style.md#10-the-maps-visual-treatment) asks for, and a Roman numeral naming which map of the run this is.
- **The chart** stays inspectable at full size, with Health on each arc and planets at zero dimmed (§3.5.1).
  Health carries over between maps, including any recovery bought at [The Crossing](../mechanics/mechanics.md#10-health-and-recovery).
- **Planet reveals** happen here when the player returns from an encounter that crossed a [Macrobian threshold](../mechanics/mechanics.md#111-planet-reveal-schedule).
  Dismissing the introduction card (§3.6.2) leaves the new planet lit in its sign on the chart.
- **Light** stands at the bottom centre, where it stands on every screen (§3.7).
- **The Crossing** replaces the diagram at the end of each map.
  A restore shows the Health the selected planet will regain alongside the full Light price.
  **Continue** below Light confirms the trades and advances to the next map or ends the run after map VII.
- **Title Screen** appears in that row once the run is over and the player closes the Prince card (§6).

### 4.2 Nodes

The map shows every route, the kind of encounter at each node and The Crossing.
Entry and The Crossing are gold.
Unvisited encounters show dark lines on a Mist disc.

- A twelve-pointed star marks a relational encounter.
  On arrival the fill takes the encounter ruler’s colour.
- A six-petalled rosette marks a narrative encounter.
  On arrival the coin takes the colour of the Prince’s house ruler (§4.5) and the circles expand around the house’s Roman numeral.

Each node also has one of four **temporal states** relative to the player's current position.
Together with content type, the state determines what's rendered:

- **Current** — the player's standing position.
  Node radius stays the same as every other state — emphasis comes from a steady bone ring around the disc and a slightly heavier disc stroke.
  There is exactly one current node per map.
- **Eligible-next** — every node **one edge away** from current that the player hasn't already visited and isn't behind them in the topology.
  Includes forward-layer neighbors *and* same-layer (horizontal) siblings, so a "sidestep" along the current layer is allowed.
  Hover or keyboard focus brings the node from 80% to full opacity.
  The eligible set surfaces a soft pulse on entry (the map-node arrival motion, `client/src/style/motion.css`).
  Backtracking is still impossible — once visited, a node is locked out, so a sidestep is a one-way street.
- **Traversed (past)** — nodes on the player's walk-path so far, excluding current.
  Full content at **full opacity** — the solid, committed past.
  What marks it as memory rather than action is stillness: no halo, no ring, no pulse.
- **Distant** — every other node, shown at 60% opacity.

Hover or keyboard focus highlights the incoming route.
The node’s glyph identifies the destination, and its accessible label names the encounter type or The Crossing.

Click or tap an eligible node to travel immediately.
With keyboard focus on the node, **Enter** or **Space** does the same.
Travel closes the map guide if it is open.
The Crossing opens directly, with **Continue** reserved for confirming trades (§4.1).
The finished run’s map remains noninteractive.

Encounters open directly unless the planetary chorus is enabled.
The chorus draws independently from the passages for the Other’s chart ruler in a relational encounter or the Prince’s house ruler in a narrative encounter.
Passages can repeat.
The full passage is ready immediately, and the player can read for as long as they wish.
Continue reveals the encounter and its first-time guide.
Relational encounters show Fortune results, while houses show the responses drawn for the visit (§3.2).

### 4.2.1 Determinism

The map seed and path reproduce the layout, encounter types and current position.
The arrival draws supply the relational rulers and house numbers.
Reproducing house colours also requires the Prince’s rising sign.

### 4.3 Node generation

The [map seed](../mechanics/map.md#4-seeding) determines the graph and each node’s kind.
Ordinary nodes have a 36 in 60 chance of a relational encounter and a 24 in 60 chance of a house.
A new Prince starts with a fixed layout and encounter types.

Activating an encounter node commits travel before the arrival draw.

- A narrative encounter draws uniformly from the twelve houses.
  The sign on the house selects the scene and determines the house ruler.
- A relational encounter draws uniformly from the [revealed planets](../mechanics/mechanics.md#111-planet-reveal-schedule) and finds an Other with that ruler.
  Later reveals leave the colours of visited nodes unchanged.

### 4.4 Mobile (deferred)

A future mobile layout could scale the map to width, allow vertical scrolling, and place the chart above it.
Existing responsive layouts remain while desktop interactions take priority.

### 4.5 House → ruler mapping (color rule)

The [house ruler](../mechanics/houses.md#2-what-the-chart-supplies) supplies the colour of the revealed node, coin, highlighted sign and encounter tint.
For example, with Aries rising, VI falls in Virgo and takes Mercury’s colour.
With Aquarius rising, VI falls in Cancer and takes the Moon’s colour.
The gallery uses its sample Prince’s chart.

### 4.6 Map ambient tint

On return from an encounter, the map keeps its [ambient tint](style.md#5-color-rules) while the player stands on that node.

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
The time field steps in 5-minute increments and coordinates are kept to 0.01°, the identity grid the onchain mint quantizes to ([chart.md §11](../mechanics/chart.md#11-identity-grid-and-chart-twins)).
The chart wheel stands beside the form, empty of planets: geometry waiting, not generating.

**Confirmation.**
Intended: a single explicit confirmation step — *"This position may only be recognized once."* — because wrong input is permanent identity.
The prototype casts on the **Cast Chart** button alone, since nothing is minted yet.

**Reveal.**
The staged Macrobian ceremony (§5.2).

### 5.2 The Reveal — staged Macrobian unfolding

After confirmation, the chart is computed (onchain per [chart.md](../mechanics/chart.md); locally in the prototype) and the seven planets paint in **one at a time, in Macrobian order**:

> Moon → Mercury → Venus → Sun → Mars → Jupiter → Saturn

Each planet appears at its computed sign placement, in its glyph and color, with a caption naming the placement and a row of glyph pips marking progress; the pacing lives in `client/src/svg/timings.ts`.
The ceremony is intentionally long enough to mask an onchain confirmation and to give the act its weight.
After all seven planets have appeared, the chart sits whole for a brief held moment.

This is the **only time** the player sees their full chart until cumulative relational encounter 32 (Saturn, the final planet to be revealed — [mechanics.md §11.1](../mechanics/mechanics.md#111-planet-reveal-schedule)).

The chart then **dims whole**: all seven planets recede to **ghost** (hairline outline, no color), the Moon included, and the planet-colored bands down the screen edge go dark and stay dark — past the reveal they only mark planets acting in an encounter.
After a beat, the Moon's **planet introduction** (§3.6.2) presents, and the Moon stands lit behind it in its computed sign.
It is the same card every later planet arrives through, so the first card earned in play is one the player has already seen.
Dismissing it leaves the chart in its starting state (per [nft.md](nft.md) and [mechanics.md §11.1](../mechanics/mechanics.md#111-planet-reveal-schedule)) and a single Continue into the first map.

Later planets are revealed one card at a time *between encounters*.
The mint is the only staged unfolding in the game.

### 5.3 NFT artifact

The NFT initially shows the Moon and six ghost planets.
The [artifact](nft.md) changes as each planet is revealed.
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

**Continue** ends the run at the seventh Crossing or when every fielded planet is still dark after leaving an encounter.
A planet revealed on that step can keep the run alive.
When the run ends, the map returns with its final chart and further travel disabled.
The final Light total stays on the map.
The same Prince card available through **Inspect Chart** (§7) opens over it, after any new planet introduction.
The player can explore the chart and download the artwork here too.

After a second, the bell sounds, the new star blooms gold at its permanent position, and any newly earned marks appear.
The bloom grows with final Light and remains visible even when the run ends with zero Light.
It settles to a thin ring that identifies the star until the card closes.
With reduced motion, the star, ring and marks appear immediately.
Closing the card early skips the remaining animation and preserves the record.

**Title Screen** then fades in below Light on the finished map.
Returning to the title preserves the Prince, revealed planets, marks and run history.
**Begin** starts the next run.

---

## 7. Chart Study Screen

The chart on the title and map shows the planets in their current state.
**Inspect Chart** opens the Prince’s natal chart and the record of play it carries.

### 7.1 Entry and exit

- On the title or map, select a planet to inspect it.
  Select it again or select elsewhere to clear it.
- In Settings, **Inspect Chart** opens the artwork with the star-field above the wheel and achievement marks below it.
  The menu item is disabled until the player creates a Prince.
- Within the artwork, a planet, sign, star or achievement mark opens a reading.
  Select another planet’s name to open its reading in the same card.
  Closing the reading returns to the artwork and restores focus to the original selection.

### 7.2 Inspection grammar

Hover or keyboard focus highlights the planet and its aspects, the sign or the achievement triangle.
Stars gain a gold ring, with the nearest star selected where targets overlap.
Click, tap or press Enter or Space to open the reading in the centre of the chart.
Clickable labels gain a gold underline on hover or keyboard focus.
The label for the current reading is plain text and stays inactive until another topic is selected.
Linked planet names keep their planetary colours.
Moving between readings uses a short crossfade where supported and switches immediately under reduced motion.
Opening a reading leaves the run untouched.

### 7.3 What's shown

The in-game panel shows current Health and run effects (§3.6.1).
The Prince artwork uses the natal chart.
Planet and sign readings centre the glyph and name together on one line, with the glyph on the left.

- **Revealed planets** open with their glyph, name, epithet and a portrait of the planet in its sign.
  Select the triangle in the upper-left corner to expand the natal stat table.
  Select the epithet to return to the planet’s portrait.
  Select the sign to read about its qualities and ruler.
  Dignity explains how the placement shifts the odds of different [house responses](../mechanics/encounters.md#5-planets-in-the-house).
  Neutral placements omit the dignity label.
  Sect explains whether the planet matches the day or night chart and gains 12 Fortune.
- **Unrevealed planets** show their sign and reveal threshold, including when reached through a link in another reading.
  Select **Unrevealed** to return from the sign description to the reveal threshold.
- **Signs** name their modality, element, ruler and any planets present.
  Select the house name to read its meaning, beginning with the same phrase used in the house encounter.
  Where a planet has its [Joy](../mechanics/encounters.md#4-joy), the reading names it and explains when it can offer an additional response.
  Select the sign name to return to the sign reading.
- **Stars** open a Journey reading with the enlarged star, Journey number, final Light and local completion date when available.
  It records either completion of all seven maps or the map where the chart went dark, naming the last relational encounter’s ruler when recorded.
- **[Achievement marks](nft.md#achievement-marks)** show the glyph, category, name, condition and earned status.
  Players can inspect all 24 marks from the start, including the Tree of Life.

### 7.4 Earned layers (deferred)

Annotation earned through play — propagated aspects brighter at rest, encountered houses marked, lifetime counts per planet — is deferred under [#32](https://github.com/kronosapiens/SpacePrince/issues/32).

### 7.5 Relationship to NFT

**Inspect Chart** renders the [Prince artwork](nft.md) from the same state intended for the NFT.
The **SVG** and **PNG** links beneath the wheel save the [permanent artwork](nft.md#downloads).
Inspection controls and temporary highlights stay in the client.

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

- **The player's chart fills the left of the canvas** at full size, in its current state (Moon visible early, ghosts for the rest), inspectable in place (§7).
  The chart is who they are; standing on the title is standing in front of yourself.
  A player with no Prince yet sees a sample chart instead, rerolled every few seconds or on a tap.
- **Wordmark "SPACE PRINCE"** beside it, with a one-line description of the game beneath.
  This is the only screen where the wordmark exists.
  On a phone, a note under Begin says the game is best played on a desktop.
- **One primary affordance:** **Begin** or **Continue** (see §9.2).
- **The settings menu** (the corner gear, present on every surface) holds audio controls, **Inspect Chart** (§7), the **Astral Codex** glossary (§9.6), **About**, the **Dev mode** switch (§8), and the alpha's build commit.
  About ends with a link to the **[Credits](../../client/src/data/chorus/index.ts)**, which list the work and translator of every chorus passage by author.
  Always available, never demanded.

### 9.2 Begin — state-dependent

The affordance's meaning depends on game state:

- **If a run is in progress**, **Continue** resumes the current map or encounter, including a resolved encounter the player has yet to leave.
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

The archived [v1 onboarding](../archive/onboard.md) opened instead on a bare line — *"A position has not yet been recognized."* — with a single **Recognize a Position** affordance; its ten-minute arc described an earlier game, but the recognition tone survives in the mint's constraints (§5.4).

### 9.5 Settings, account, wallet

Account, wallet, and configuration management are **not** intended as in-game surfaces: they would live in the **Cartridge Controller** web wallet's config modal once the game is onchain.
The prototype's settings menu holds only what the local game needs — audio, the codex, inspection, the About text, and the Dev mode switch.

### 9.6 Primer — the framing and the codex

The game's explanatory copy surfaces in two places, by length:

- **The framing** — the [opening paragraphs](../../client/src/copy/flavor.ts) in `PRIMER_FRAMING`.
  Shown **once**, at first arrival, between the Title (§9.4) and Mint (§5).
  It says what the player is (a cosmic entity travelling the universe gathering Light) and what they will do: meet others, whose planets act and whose own planets answer.
  It names Light and none of the actions or stats; Damage, Heal and Health are taught in play.
  It says what Light is: generated by answering according to the circumstance, and becoming a star at a journey's end.
  It previews only enough to intrigue and orient, and stays short enough that **`Continue`** remains above the fold at 800px tall.
  "Clicking past" the framing *is* choosing to begin — the gesture leads into the mint, not around it.
- **The codex** — the explicit account of the game's terms.
  Today it is the **Astral Codex**, a glossary of every term of art the player meets (`client/src/copy/codex.ts`), opened from the settings menu on any surface.
  **Opt-in, never gated.**
  The long-form account of astrology and the game drafted in [primer.md](../writing/primer.md) — usable as a standalone explainer outside the game — is not in the client, nor is the framing's planned *"New to astrology? Read on →"* affordance into it.

**Returning players never see the framing.**
A player who already has a Prince enters through Begin (§9.2, continue or new run) and bypasses it entirely; the codex stays available for whoever wants it.
This is *front-load intent, not information* made literal ([intent.md](../intent.md), Audience): the short thing is unavoidable, the long thing is summoned.

---

## 10. Navigation

The play loop alternates between Map and Encounter, generating a new map after each non-final L7 completion.
When a run ends, the star arrives on the Prince card over the final map.
Closing the card reveals **Title Screen** (§6).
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

- [style.md](style.md) — the visual vocabulary and its rules.
  This document specifies *which surfaces exist* and what they are for; style.md specifies *what they are drawn with*.
- [music.md](music.md) — what each surface sounds like.
- [intent.md](../intent.md) — the audience, the felt qualities, and the influences each screen should serve.
- [map.md](../mechanics/map.md) — map topology (rendered on the Map screen).
- [chart.md](../mechanics/chart.md) — chart computation (rendered on the Encounter screen and at inspection).
- [houses.md](../mechanics/houses.md) — what each house fixes and what the chart and run supply.
- [encounters.md](../mechanics/encounters.md) — the house encounter's options, eligibility, and resolution.
- [mechanics.md](../mechanics/mechanics.md) — relational resolution.
- [nft.md](nft.md) — the artwork shown in **Inspect Chart** and its onchain rendering plan.
- [planets.md](../writing/planets.md) — the planetary archetypes the study glosses and introductions draw on.
