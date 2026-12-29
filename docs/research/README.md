# Research by design question

[Balance](#balance) · [Game design](#game-design) · [Astrology](#astrology) · [Writing](#writing) · [Chorus and music](#chorus-and-music) · [Early designs](#early-designs)

Each study describes the rules and assumptions of its time.
Use the [maintained guides](../README.md) for current decisions and [GitHub issues](https://github.com/kronosapiens/SpacePrince/issues) for proposals and open questions.
When guidance changes, keep the original findings, disagreements and limits with their sources.

## Balance

### Why did recovery move to the Crossing?

In the [December 2026 experiments](balance/historical/report.md#why-separate-shops-from-stories), reliable access to healing helped more than expanding house menus alone.
Putting a shop at each exit encouraged rushing until [upgrades rewarded detours](balance/historical/growth.md).
The [replay](balance/historical/replay/README.md) includes group healing, while [the Crossing](../mechanics/mechanics.md#10-health-and-recovery) restores one planet per purchase.

### Does it matter which planet you train?

In the [December 17–21 study](balance/playing-to-the-ruler.md#results-with-the-merged-rules), choosing the house offer deliberately improved scores on fully unlocked charts.
The benefit of choosing particular planets remained uncertain.
The [balance studies](balance/README.md) also compare following the ruler with always attacking.

### Why count Light from losses?

In a [map VII experiment](balance/playing-to-the-ruler.md#why-measure-final-light), one more encounter reduced finishes but increased average final Light.
The [evaluation guide](../evaluation.md) explains how to compare strategies across all starts.
The [October studies](balance/README.md#what-did-the-october-2026-simulations-test) used earlier rules for Necessity and house prices.

## Game design

### Can a choice be tense if the player knows the outcome?

The [September 2026 survey](game-design/survey.md) contrasts hidden risks in [FTL](game-design/ftl.md) with visible costs that last the rest of the run in [Slay the Spire](game-design/sts.md).
The version of Space Prince described there had 24 scenes and recurring Necessity.
The [current catalogue](../mechanics/encounters.md#7-scene-identity-and-selection) has 432 scenes, three per house and sign.
Each Prince can encounter any of the three scenes and [draws responses](../mechanics/encounters.md#1-choosing-an-exchange) on each visit.
The player sees the cost and outcome before committing.
[#75](https://github.com/kronosapiens/SpacePrince/issues/75) asks what additional scenes would offer.

### What happened when every choice in a scene carried a cost?

Adding [compulsory costs](https://github.com/kronosapiens/SpacePrince/pull/45) to some of the [720 scenes](https://github.com/kronosapiens/SpacePrince/pull/17) sometimes led simulated players to visit a house they had skipped and sometimes to avoid one.
Across 720 paired runs, no strategy showed a clear change in mean Light.
The [study script](https://github.com/kronosapiens/SpacePrince/blob/af0ebbf9d342c282e134d2cae197344dd5dda87d/client/scripts/eval-narrative-catalogue.ts) predates [fixed house menus](https://github.com/kronosapiens/SpacePrince/pull/76).
The [current draw](../mechanics/encounters.md#1-choosing-an-exchange) can still produce a choice between two costs.

### Have we tested weaker actions for wounded planets?

The [planned comparison](https://github.com/kronosapiens/SpacePrince/issues/24#issuecomment-6870578248) never ran.
The game changed [how the Other chooses a move](../mechanics/mechanics.md#114-the-others-move) and kept [full strength until combustion](../mechanics/mechanics.md#6-direct-resolution).
[Scaling with remaining Health](https://github.com/kronosapiens/SpacePrince/issues/62) remains open.

### When should a Prince earn a mark?

The [September comparison](game-design/achievements.md) of [FTL](game-design/ftl-achievements.md) and [Slay the Spire](game-design/sts-achievements.md) favored recognizing a feat even if the run later fails.
It proposed twenty candidates.
The [current catalogue](../mechanics/mechanics.md#112-achievements) has 24 permanent marks.
[Targeted trials](https://github.com/kronosapiens/SpacePrince/pull/98) earned The Hermit 11 times in 500 attempts and The Conqueror zero times in 4,000, before [the Crossing changed the rules](https://github.com/kronosapiens/SpacePrince/pull/103).

### Which routes can the map generate?

Open the [April prototype](../mechanics/tree.html) locally to explore the [32 layer patterns](../mechanics/map.md#2-topology-grammar).
It numbers layers from the top.
The [client](../../client/src/game/map-gen.ts) counts from the bottom, so the [May correction](https://github.com/kronosapiens/SpacePrince/commit/e99a735f1899f568795415d6c5f015c9658fe4df) changed which numbered node reaches every pair in a stretch.

## Astrology

### Where did a particular house–planet interpretation come from?

Each of the [84 placements](../writing/house-planet-matrix.md#source-basis) has a **Basis** linking to the readings behind it.
For [Jupiter in VI, Labor](../writing/house-planet-matrix.md#jupiter-vi--labor), the writers compared two independent readings with [Firmicus’s account of skilled work under adverse conditions](astrology/house-planet-traditional-notes.md#jupiter-in-vi).
The Prince can want fulfilling work even when skill brings no better terms.
For the [October review](https://github.com/kronosapiens/SpacePrince/blob/148d07141d7fec1d7a809e3eeb42b6775cde008d/spec/research/HOUSE_PLANET_REVIEW.md), a writer drafted [38 scene ideas](https://github.com/kronosapiens/SpacePrince/blob/148d07141d7fec1d7a809e3eeb42b6775cde008d/spec/research/HOUSE_PLANET_SCENE_EXERCISE.md) without seeing the originals.
Some repeated the same imagery or fit a different house just as well.

### What changes with the house, sign or occupant?

The [historical sources](astrology/astrology.md#favorable-and-unfavorable-houses) distinguish a house’s prominence from its favorability.
The [sign notes](astrology/sign-notes.md#how-a-sign-qualifies-a-house) suggest people, places and seasons for the [scene](../writing/scenes.md#the-sign).
In [earlier trades](https://github.com/kronosapiens/SpacePrince/issues/10#issuecomment-6159675987), choosing an offer without Light could bypass a dignity penalty.
Today the [house fixes the offers](../mechanics/houses.md#1-what-a-house-fixes) and the game weights the draw by the [combined dignity](../mechanics/encounters.md#5-planets-in-the-house) of unlocked occupants.

### Why do the planets arrive Moon first?

The [unlock order](../mechanics/mechanics.md#111-planet-unlock-schedule) is the [Chaldean order](astrology/kabbalah-hermetic-notes.md#the-order-of-the-planets) of the spheres, read outward from the Moon.
Macrobius lists what the soul acquires at each sphere on its way down, Saturn first; the Hermetic *Poimandres* lists what it gives up on the way back.
The [notes](astrology/kabbalah-hermetic-notes.md#the-souls-journey-through-the-spheres) quote both, and show that Macrobius himself preferred a different order.

### Which Tree of Life does the map draw?

Applied to the [one pattern in 32](../mechanics/map.md#canonical-reference), the map's edge rules produce [Cordovero's arrangement](astrology/kabbalah-hermetic-notes.md#the-tree-and-its-twenty-two-channels) of the twenty-two channels.
Kircher engraved a different arrangement, and the Golden Dawn put its letters and Tarot trumps on his.
The reference image `img/tree-bahir.svg` copies a figure from Aryeh Kaplan's 1979 translation of the Bahir; the Bahir itself has no diagram.

### Where do the planet and element colors come from?

The [palette](../presentation/style.md#planetary-palette) draws on the Golden Dawn's [Queen scale for planets and King scale for elements](astrology/kabbalah-hermetic-notes.md#colors), first printed in Crowley's *Liber 777* (1909).
Older lists in the Tikkunei Zohar, the *Picatrix*, Ficino and Agrippa give the planets other colors, and none is a spectrum.
The [Golden Dawn colors issue](https://github.com/kronosapiens/SpacePrince/issues/113) holds the palette comparisons and the tests still open.
[astrology.md](astrology/astrology.md#the-occult-revival-18th19th-c) places the Order in the history of astrology.

## Writing

### How can the same choice express different motives?

The [drives research](writing/drives.md#the-prince-and-the-player) distinguishes the Prince’s possible wants from the player’s experience.
A Prince might act from envy while the player is curious.
The [writing guide](../writing/README.md#what-the-prince-might-want) leaves room for both.
[Issue #58](https://github.com/kronosapiens/SpacePrince/issues/58) asks whether a consequence carried into a later encounter can connect otherwise independent scenes.

### What made short scenes easier to read?

In [reader comparisons](writing/narrative-voice.md#scene-development-feedback), a direct request worked better than a reported one.
Rephrasing the scene about a key never made the stakes clear.
The reader preferred the flow of three [Gibran-inspired revisions](writing/narrative-voice.md#ab-scene-comparisons), without isolating why.
[The later voice guide](https://github.com/kronosapiens/SpacePrince/pull/50) gave convictions to speakers and kept the [narration plain](../writing/README.md#voice).

## Chorus and music

### How much of the chorus was checked against primary texts?

The [sourcing record](chorus/README.md) identifies editions and permissions for the [seven voices](../writing/planets.md).
The [November review](https://github.com/kronosapiens/SpacePrince/pull/43) checked 108 of 131 passages against primary texts and reviewed the other 23 editorially.
The [chorus](../../client/README.md#planetary-chorus-at-encounter-entry) defaults to off in production.

### How can the planets sound distinct and still belong together?

The [June sketches](../presentation/music-sketches/README.md) varied mode and meter over a shared tonic.
The [music guide](../presentation/music.md) describes the later themes, including changes to Saturn.

## Early designs

### What survived the first version of the Prince?

The [v1 archive](../archive/README.md) preserves Think, Wait and Fast, Permission, the contract model and the original artwork.
[Siddhartha’s influence](../intent.md#siddhartha-hermann-hesse) survives in how the player chooses to engage.
The [identity discussion](https://github.com/kronosapiens/SpacePrince/issues/22#issuecomment-6676586687) explains why the game addresses [the Prince](../intent.md#the-prince) as you.

### How much explanation does the first encounter need?

An [early draft](https://github.com/kronosapiens/SpacePrince/blob/823a83f956b2289b9bce2c24dd907760facf5a7d/spec/v2/ONBOARD.md) aimed to let the player [observe before choosing](https://github.com/kronosapiens/SpacePrince/issues/22#issuecomment-6673812591).
[Playtesters struggled to see why the choice mattered](https://github.com/kronosapiens/SpacePrince/issues/22).
After revising the openings and guides, the team [dropped turn-by-turn narration](https://github.com/kronosapiens/SpacePrince/issues/35#issuecomment-6879007871).
See the [primer](../writing/primer.md) and [screen guides](../presentation/screens.md) for the current approach.
