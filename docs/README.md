# Space Prince docs

The design references for Space Prince, organized by responsibility.
Docs record intended behavior; code records implemented behavior.
When they disagree, investigate rather than assuming either is right, and update the reference when a change in guidance lands.
Proposals, experiments, and open questions live in [GitHub issues](https://github.com/kronosapiens/SpacePrince/issues); what a particular change did and why lives in its PR.
New design decisions are recorded only with the user's agreement.

## Responsibilities

| Material | Home |
|---|---|
| Premise, audience, desired experience, influences | [intent.md](intent.md) |
| Player heuristics, scoring and balance comparisons | [evaluation.md](evaluation.md) |
| Current rules and the rationale that matters | [mechanics/](mechanics/) |
| Visual, musical, interaction, and artifact guidance | [presentation/](presentation/) |
| Authoring guidance and matrices | [Writing Space Prince](writing/README.md) |
| Sources, historical comparisons and replay materials | [Research by design question](research/README.md) |
| Feature ideas, unresolved questions, experiments, implementation plans | GitHub issues |
| What an implementation changed and why | PR description and discussion |
| Exact constants, types, player copy, tuned presentation values | Code: `client/src/game`, `client/src/copy`, `client/src/svg`, `client/src/style` |
| How the prototype is wired, diagnostic commands, DNS | [client/README.md](../client/README.md), [dns.md](dns.md) |
| Deliberately retained design history | [archive/](archive/README.md) |

## Reading paths

**Balance.**
Use [evaluation.md](evaluation.md) to plan a change and compare it with the same strategies, charts and measures.

**Mechanics.**
Start with [mechanics.md](mechanics/mechanics.md) for relational encounters, Fortune, recovery at the Crossing and scoring Light.
See [state.md](mechanics/state.md) for what the game stores, derives and records as events.
[houses.md](mechanics/houses.md) explains what each house fixes and what the chart and run supply.
[encounters.md](mechanics/encounters.md) lists the offers and explains how the game draws responses and resolves the player’s choice.
[map.md](mechanics/map.md) is the map grammar and [chart.md](mechanics/chart.md) chart construction.

**Presentation.**
[screens.md](presentation/screens.md) for the screen set and the rules that hold the surfaces together (register, client honesty, interaction grammar), [style.md](presentation/style.md) for the visual vocabulary (primitives, stroke scale, palette, faces, motion), [music.md](presentation/music.md) for the sonic one, and [nft.md](presentation/nft.md) for the artifact.
Composition (where things go, how large, how fast) is decided in the running client and lives beside its tokens.

**Writing.**
Start with [Writing Space Prince](writing/README.md) for the timeless setting, the Prince’s possible motives, and the voice of the cosmic fable.
[Writing a house encounter](writing/scenes.md) applies that guidance to the twelve houses and their choices.
Consult the [house](writing/house-matrix.md), [house and planet](writing/house-planet-matrix.md), and [planet and sign](writing/planet-matrix.md) references for particular meanings.
[Planetary archetypes](writing/planets.md) covers each planet’s voice and the [primer](writing/primer.md) covers the game explaining itself.
The [client writing index](../client/README.md#where-to-edit-the-writing) links to the text players see, including [house scenes](../client/src/data/narrative/) and [chorus passages](../client/src/data/chorus/).

**Onchain.**
[state.md](mechanics/state.md) for the intended contract storage against the prototype's shapes, [chart.md](mechanics/chart.md) for the Cairo-first chart derivation and the identity grid, and the determinism sections of [nft.md](presentation/nft.md) for the onchain renderer.
The derivation crate is `cairo/crates/star_chart`, consuming `engine_v6` from the [`astronomy-cairo`](https://github.com/kronosapiens/astronomy-cairo) repository as a pinned git dependency.

## Research and archive

[Research by design question](research/README.md) connects findings to the rules each study tested and the guidance that applies today.
For the tradition behind the rules, [astrology.md](research/astrology/astrology.md) gives the history and the [kabbalistic and Hermetic source notes](research/astrology/kabbalah-hermetic-notes.md) the passages behind the map, the palette and the order of the planets.
The [archive](archive/README.md) holds the earlier v1 design.
