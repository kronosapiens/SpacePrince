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
| Player heuristics, scoring and balance comparisons | [EVALUATION.md](EVALUATION.md) |
| Current rules and the rationale that matters | [mechanics/](mechanics/) |
| Visual, musical, interaction, and artifact guidance | [presentation/](presentation/) |
| Authoring guidance and matrices | [Writing Space Prince](writing/README.md) |
| Sources, historical comparisons and replay materials | [Research by design question](research/README.md) |
| Feature ideas, unresolved questions, experiments, implementation plans | GitHub issues |
| What an implementation changed and why | PR description and discussion |
| Exact constants, types, player copy, tuned presentation values | Code: `client/src/game`, `client/src/copy`, `client/src/svg`, `client/src/style` |
| How the prototype is wired, diagnostic commands, DNS | [client/README.md](../client/README.md), [DNS.md](DNS.md) |
| Deliberately retained design history | [archive/](archive/README.md) |

## Reading paths

**Balance.**
Use [EVALUATION.md](EVALUATION.md) to plan a change and compare it with the same strategies, charts and measures.

**Mechanics.**
Start with [MECHANICS.md](mechanics/MECHANICS.md) for relational encounters, Fortune, recovery at the Crossing and scoring Light.
See [STATE.md](mechanics/STATE.md) for what the game stores, derives and records as events.
[ENCOUNTERS.md](mechanics/ENCOUNTERS.md) gives the rules of a house encounter (the places and their exchanges, each house's options, resolution) and [HOUSES.md](mechanics/HOUSES.md) what each house fixes and what the chart and run supply.
[MAP.md](mechanics/MAP.md) is the map grammar and [CHART.md](mechanics/CHART.md) chart construction.

**Presentation.**
[SCREENS.md](presentation/SCREENS.md) for the screen set and the rules that hold the surfaces together (register, client honesty, interaction grammar), [STYLE.md](presentation/STYLE.md) for the visual vocabulary (primitives, stroke scale, palette, faces, motion), [MUSIC.md](presentation/MUSIC.md) for the sonic one, and [NFT.md](presentation/NFT.md) for the artifact.
Composition (where things go, how large, how fast) is decided in the running client and lives beside its tokens.

**Writing.**
Start with [Writing Space Prince](writing/README.md) for the timeless setting, the Prince’s possible motives, and the voice of the cosmic fable.
[Writing a house encounter](writing/SCENES.md) applies that guidance to the twelve houses and their choices.
Consult the [house](writing/HOUSE_MATRIX.md), [house and planet](writing/HOUSE_PLANET_MATRIX.md), and [planet and sign](writing/PLANET_MATRIX.md) references for particular meanings.
[Planetary archetypes](writing/PLANETS.md) covers each planet’s voice and the [primer](writing/PRIMER.md) covers the game explaining itself.
The client holds the [scenes](../client/src/data/narrative/) and [interface copy](../client/src/copy/).

**Onchain.**
[STATE.md](mechanics/STATE.md) for the intended contract storage against the prototype's shapes, [CHART.md](mechanics/CHART.md) for the Cairo-first chart derivation and the identity grid, and the determinism sections of [NFT.md](presentation/NFT.md) for the onchain renderer.
The derivation crate is `cairo/crates/star_chart`, consuming `engine_v6` from the [`astronomy-cairo`](https://github.com/kronosapiens/astronomy-cairo) repository as a pinned git dependency.

## Research and archive

[Research by design question](research/README.md) connects findings to the rules each study tested and the guidance that applies today.
The [archive](archive/README.md) holds the earlier v1 design.
