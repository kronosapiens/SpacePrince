# Space Prince — Intent

*Why the game is the way it is: the premise, the audience, the experience it is after, and the work it leans on.*

The rules that currently realize this intent are in [mechanics](mechanics/), the surfaces in [presentation](presentation/), and the writing material in [writing](writing/).
Those are revisable ways of achieving what this document describes; when a rule and the intent pull apart, the question is which one to change, not which one wins.

## Premise

A player mints a **Prince**: one moment and place, a latitude, a longitude, and a time, resolved into a natal chart of seven planets.
The position is recognized, not invented, and it can be recognized only once.
The chart is the character sheet, the save file, and the artifact the player owns, all the same object.

Play is a journey of encounters, with other charts and with the houses of the player's own, informed by Siddhartha's attention to lived experience (below).
When two charts meet, the player chooses which planet answers and how, and the chart’s aspects carry the consequences.
When the Prince returns to a house, its sign stays the same and both the scene and the responses can change.
The Prince generates **Light** by responding skillfully to each circumstance: energy gathered across the journey and expended to restore the chart, with what is left at a journey's end becoming one star in the Prince's sky.
Health wears down, planets combust and return, and a run ends by completion or by every planet going dark.
Either way the world records the Light that remains.

The canonical definition of Light:

> Light is the energy you generate by responding skillfully to your circumstance.
> You can expend it to restore yourself, and what is left at a run's end becomes a star.

Training strengthens planets within a journey.
Over many journeys the chart fills in, one planet at a time, and the player’s reading of it deepens.

Space Prince is a cosmic fable set on many small worlds under a sky people come from and return to.
The [writing guide](writing/README.md) grounds the journey in timeless human experiences, with room for wonders that go unexplained.

## Audience and exposition

The player we build for is the **curious outsider**: drawn by the art, the mystery, or the artifact, who knows no astrology and is not asked to believe in any of it.
Astrology is taught from zero, as a language for reading agents, roles, and change, with every term introduced on first use.
The game is a gateway into astrology, not a test of it.

The governing rule is to **front-load intent, not information**.
A newcomer should arrive knowing why this matters and what they will do, enough to form intent, and learn the concepts by living them.
Exposition is generous in availability and invisible by default.
It is delivered deepest-on-demand: a short framing at first arrival, each screen's guide the first time a Prince meets it, the inspect annotations and the glossary when summoned, and the long-form primer for whoever wants it.
Offer a foothold; never force a lesson.
The guides teach in the game's own words, one plain word per term ([screens.md §1.2](presentation/screens.md)).

## The experience

The player should feel they are learning a symbolic language, not optimizing a system.
Early runs are mechanics and a diagram; in the middle the patterns start to read symbolically; late, the player reads their own chart fluently.
This progression requires no mechanical change.
The game does not become meaningful; the player becomes literate.

The client holds to a few qualities in service of that:

- **Never rush.** Transitions and text have pacing, and silence is a design tool.
- **Never flatten the mystery.** Even at full progression the chart should feel partially opaque, not because information is hidden but because symbolic meaning is inexhaustible.
- **Never generate text.** Every line the player reads is authored; composing a surface from authored lines (the 432 house scenes, the seven encounter openings) honors this.
- **Client honesty.** Anything derivable from public state is shown, and nothing determined is framed as a gamble ([screens.md §1.1](presentation/screens.md#11-client-honesty)).
- **Failure is canonical.** Combusting out is acknowledgment, not punishment; the star is the same kind of mark either way.

What the game is not: a hero collector, a loot treadmill, a competitive ladder, a belief-driven astrology simulator, or a free-to-play engagement machine.
It is not trying to entertain so much as to reward attention.

## The Prince

You are the Prince.
Your own chart is the character sheet, and the position is how you were recognized: one place and time, once.
Siddhartha guides the Prince's openness to lived experience: each encounter offers a partial view, and interpretation belongs to the player.
Enlightenment is the player's, not the game's: more stars and more marks point to mastery, but it is not something a run can complete or the artifact can represent.
The Prince is addressed in the second person, in the scenes and in the house–planet entries.
No two Princes occupy the same position; many may share a chart, and chart twins are siblings in nature, not duplicates.
The Prince NFT is the Prince: if it exists the Prince exists, and if it changes the Prince has changed ([nft.md](presentation/nft.md)).

Lore, where it exists, is structural rather than expository: no omniscient narrator, no timeline, no villains; facts and state are canon, and interpretation belongs to the player.

## The chain and the client

Space Prince is intended to be a fully onchain game.
Identity, chart derivation, run state, resolution, and the artifact are meant to be computed and held on Starknet, so the chain is canon and the client reveals what already exists.
Where a design needs hidden information, it is hidden onchain, as entropy that does not exist yet, never by the client.

The current client is a local prototype: no wallet, no RPC, no contract calls, charts from a real ephemeris, state in `localStorage`.
It is where composition is decided by looking, and its rendering surface is meant to survive the integration unchanged.
The chart-derivation crate exists in `cairo/`; the game contracts do not yet (see the onchain reading path in [docs/README.md](README.md)).

## Influences

Space Prince borrows pressure, not resemblance, from each of these, and diverges where optimization would overwhelm meaning.

### Astrology, as a symbolic system

The dense symbolic language, cyclical balance, and non-hierarchical typology of Hellenistic astrology are the design substrate.
The game asserts nothing about whether astrology is true, only that it is useful: a fixed but expressive identity space with meaningful asymmetry and no dominant build.
[astrology.md](research/astrology/astrology.md) traces the tradition and its sources.

### Kabbalah and the Hermetic tradition

Three later readings of the same sky shape what the player sees.
*Sefer Yetzirah* counts the world in ten numbers and twenty-two letters, the seven planets and twelve signs among them, and reads each one in the world, the year and the soul at once; the kabbalists drew that count as a tree.
[The map](mechanics/map.md) is a tree of this kind, and once in a while the Tree itself.
Late antiquity made the order of the spheres a road for the soul, and the [planets arrive](mechanics/mechanics.md#111-planet-unlock-schedule) in that order.
The [palette](presentation/style.md#planetary-palette) draws on the Golden Dawn's Queen scale for planets and King scale for elements.
The [source notes](research/astrology/kabbalah-hermetic-notes.md) hold the passages, and say where these traditions disagree with one another.

### Siddhartha (Hermann Hesse)

The spiritual reference for self-discovery through lived experience.
Each encounter is meaningful on its own in any order; the player may find connections without following a prescribed sequence of lessons.
The planets are partial teachers, each giving something and none the whole.
The cosmos is the river, a presence to listen to rather than an opponent to defeat.
Other Princes are Govinda: different coordinates, different journeys, no judgment between them.
Familiar kindness and difficult exchange can both generate Light; an encounter need not teach a lesson.
The archived v1 action space, the Think / Wait / Fast postures ([archive](archive/design.md)), came from Siddhartha's answer to Kamaswami; the postures did not survive, the sensibility did.

### The Prophet (Kahlil Gibran)

The reference for what a person in a scene may believe and say: a precise claim about an ordinary thing, which the listener is free to dispute.
Its chapters share the houses' subjects, among them houses, children, work, marriage, friendship, and death.
The [writing guide](writing/README.md#voice) gives such convictions to speakers and keeps the narrator plain.
The Prince's feelings and interpretation remain the player's.

### The Name of the Wind (Patrick Rothfuss)

Kvothe sings for his pipes without knowing whether anyone will take up the other part of the duet.
For a moment the performer is listening as intently as anyone in the room.
Take from that performance the pleasure of doing something well and the vulnerability of needing an answer.
Sometimes the [Prince risks being heard](writing/README.md#love-and-heartbreak).
Sometimes [the player gets to answer](writing/scenes.md#give-the-player-the-next-move).

Rothfuss can suggest a long history by showing what someone does in a moment.
In the houses, keep that history on the scale of [an individual life](writing/README.md#suggest-a-life-in-a-gesture).
A player can recognize a family habit on a first visit, wherever the journey takes them next.

### The Little Prince (Antoine de Saint-Exupéry)

[The Little Prince](https://en.wikipedia.org/wiki/The_Little_Prince) sets the scale of the fable.
Each small world has someone on it and one thing they care about.
A traveller arrives, asks a plain question, and goes on.
The sky is a place people come from and return to, and nothing in it is explained by machinery.
Its inhabitants are caricatures and its episodes carry morals; ours are people with understandable wants, and an encounter need not teach.
[Let the sky be a place](writing/README.md#let-the-sky-be-a-place) applies this to encounters.

### Hyperion (Dan Simmons)

In [Hyperion](https://www.penguinrandomhouse.com/books/167468/hyperion-by-dan-simmons/) travellers share a road and carry private reasons for it.
An encounter with another Prince can show one of those reasons and leave the rest of that life unseen.

### FTL: Faster Than Light

The structural reference.
The ship is always visible, so the chart is always present and narrative beats happen against the same anchor rather than on separate screens.
Sectors become maps, nodes become encounters, and scarcity becomes constraint: a Prince is never out of anything, only no longer permitted to act in certain ways.
Its soundtrack's explore and battle variants of one theme shape the music ([music.md](presentation/music.md)).

### Slay the Spire

The combat rhythm of telegraphed intent: the Other's action is announced, the player chooses, the Other's action resolves, then the player's.
It is sequential rather than simultaneous, with preemption when the Other's action combusts the player's acting planet.
Its events shape the house scenes.
The map shows what is known before travel, and the player sees the consequences of each response before committing.

### Others, briefly

- **Star Wars**: a lived-in world, where things are worn and mended and the mysterious is taken for granted.
- **Hades**: failure as forward motion; a personified cast on its model was considered and rejected, so the planets stay ambient.
- **Loot Survivor**: proof that a roguelike can live onchain; Space Prince asks what that looks like when identity replaces inventory.
- **Into the Breach**: perfect information and weighty single actions, which became client honesty.
- **Braid**: a core mechanic that embodies its theme; the astrological system is a metaphor for identity and fate.
- **Outer Wilds** (progress as knowledge), **Cultist Simulator** (a symbolic system as mechanics), **Disco Elysium** (fixed identity as constraint, failure as the interesting outcome), **Wildermyth** (history written into the character), and the tabletop die (visible, ritualized, legible randomness) each lend one idea.
- David OReilly’s *Everything* inspired the [planetary chorus](research/chorus/README.md) and its [seven voices](writing/planets.md).

## Economics

Economics exist to reinforce commitment, not to extract value or accelerate outcomes.
Money may acknowledge commitment; it may never improve outcomes, influence randomness, restore permission, or undo recorded history.
Inspecting the Prince, waiting, and returning are always free.

The Prince is a standard ERC-721, freely transferable.
Its value is as an artwork that records play: each run leaves a star and each earned mark a glyph, so a played Prince is a different object from a fresh one ([nft.md](presentation/nft.md)).
The intended pricing is a flat mint fee of about $5 that includes five runs, then about $1 per run, with a paymaster covering the gas.
The target is an average of about $0.50 of gas per run; a single long run may cost more.
If gas runs over, the game gets harder or shorter; the price and the paymaster stay.
The ephemeris runs only at mint, and the Others are minted Princes.

Achievements carry a Prince's progression past the planet unlocks.
A free sample run stays in the browser, so it costs no gas.
What happens if a game reaches a gas limit remains open ([#31](https://github.com/kronosapiens/SpacePrince/issues/31)).

## Open questions

The plan for completing the design is [#51](https://github.com/kronosapiens/SpacePrince/issues/51): three items that decide whether chart-to-chart encounters land, then four that finish the design.

- [#52](https://github.com/kronosapiens/SpacePrince/issues/52): what Light is, and what has to change to fit it.
- [#24](https://github.com/kronosapiens/SpacePrince/issues/24): making the Other respond to the player, by Health or by answering in kind.
- [#35](https://github.com/kronosapiens/SpacePrince/issues/35): the chart-to-chart encounter's words at every level.
- [#34](https://github.com/kronosapiens/SpacePrince/issues/34): the end-of-run beat, where the run's Light becomes a star.
- [#31](https://github.com/kronosapiens/SpacePrince/issues/31): the per-run gas budget, maturity, and a free sample run.
- [#32](https://github.com/kronosapiens/SpacePrince/issues/32): deferred presentation (run history, chart study layers, map valence cue, shareable runs).
