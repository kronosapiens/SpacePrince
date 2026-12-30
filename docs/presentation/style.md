# Space Prince — Visual Style

*The vocabulary the client draws with.*

[intent.md](../intent.md) describes how the game should feel.
This document defines what it is drawn with — the primitives, the stroke scale, the palette, the four faces, the motion grammar — so that two engineers and one illustrator working in different rooms produce a coherent object, and so the client and the onchain renderer draw the same one.
It holds the vocabulary and its rules, not the tuned values.
Sizes, radii, opacities and durations are decided by looking, and each lives beside the code that uses it: `client/src/svg/chart-style.ts`, `prince-style.ts`, `palette.ts`, `viewbox.ts`, `timings.ts`, and `client/src/style/tokens.css` and `motion.css`.

The guiding principle:

> **Every screen is the same drawing, continued.**

The chart, the map, the encounter, the menus — all of it is one visual artifact in vector space.
There is no "game UI layer" sitting on top of "game art."
There is one drawing.
The client renders portions of it.

---

## 1. Inherited Constraints

These are not negotiable inside this document — they come from elsewhere in the design.

- **SVG-native.**
  The NFT chart is generated entirely on-chain as SVG (see [nft.md](nft.md)).
  The rest of the client renders in the same medium so the artifact a player owns is visually continuous with the world they play in.
  No raster art, no 3D, no canvas-rendered scenes.
  - *Exception — UI chrome.*
    Client-only readout chrome (e.g. the study stats panel) may embed HTML via `<foreignObject>` when a real layout engine earns its keep — tables, wrapping prose, auto-sizing.
    This is **not** for the chart art or anything that is or resembles the on-chain artifact; those stay pure SVG.
    The line is: chart/world = SVG, data readouts = HTML-in-SVG, both still inside the chart's coordinate space and palette.
- **Planetary and elemental palette.**
  Planets carry identity and elements distinguish the four stats (§5).
  The interface draws from this palette, the aspect and warning colors, and a small neutral scale.
- **One planet tints each surface.**
  The screen's ambient color is the planet that owns the surface — the encounter's ruler, the map node the player stands on (§5).
  The tint is global; the chart, map, and chrome all sit inside it.
- **Diagram as world.**
  The chart is the visual ground.
  It is never a corner HUD.
  The map is a diagram of emanation, not a level select.
  The encounter is two charts speaking, not a battle screen.

### Art references

The visual language draws from **spiritual abstraction** — art that uses geometry, color, and symbol to point at the numinous.

- **Hilma af Klint:** bold shapes, layered circles, organic symmetry, color as revelation.
- **Wassily Kandinsky:** composition through geometric tension, color relationships as emotional grammar.
- **Alejandro Jodorowsky:** alchemical imagery, tarot-inflected symbolism, sacred geometry that's alive and a little dangerous.

The aesthetic is **shapes, rainbows, alchemy, spirituality**.
Not pixel art.
Not sci-fi chrome.
Not medieval parchment.
Clean geometric forms saturated with color, arranged with the logic of a mandala or a diagram of correspondences.

---

## 2. Geometric Vocabulary

The client draws with a closed set of primitives.
Anything not on this list requires a deliberate exception.

### Allowed primitives

- **Circle.**
  The dominant form.
  Planets, nodes, orbits, halos, the outer chart ring.
  Hilma af Klint's vocabulary almost entirely.
- **Line segment.**
  Aspect lines, pillar paths, corona streamers (§5).
  Always straight.
- **Arc.**
  Sign boundaries on the chart wheel, partial halos around active planets, sweep transitions.
- **Polygon — regular only.**
  Triangles (trines), squares (squares), hexagons (sextiles), dodecagons (the zodiac itself).
  Irregular polygons are forbidden.
- **Spiral.**
  Reserved.
  One spiral per screen, maximum.
  Used for emanation cues and rare cosmic moments.
- **Glyph.**
  Astrological characters for the seven planets and twelve signs, and SVG triangles for the elements.
  Standard Unicode in v1 (♉ ♓ ☉ ♀ etc.); authored SVG paths reserved as a later option if Unicode proves insufficient.
  Drawn once, reused everywhere.
  No alternates.

### Forbidden primitives

- Bezier curves outside of authored glyphs.
  The world does not draw freehand.
- Rectangles with rounded corners.
  If something needs to be a rectangle, it is a rectangle; if it needs to be soft, it is a circle.
- Dashed or dotted lines.
  Lines are solid.
- Drop shadows.
  Depth is communicated through layering, opacity, and stroke weight, not through simulated lighting.
- Gradients on strokes.
  Only fills receive gradients (§5).

The vocabulary should feel like a Hilma af Klint plate or a Renaissance armillary diagram — a small set of marks combined with discipline, not a wide set used loosely.

---

## 3. Stroke Scale

Stroke weights are units on the **chart's** `20 20 960 960` viewBox, and only that.
They do not travel: the run map and the encounter seam render at their own unit scales (~1.4px and 1px per unit against the chart's ~0.67), so the same number is a different line there.
`MapDiagram`'s `TIER` is tuned in its own units and stays that way.

| Name        | Weight | Role               | Carries                                                                    |
|-------------|--------|--------------------|-----------------------------------------------------------------------------|
| Light       | `1u`   | ground             | Substrate, aspect web at rest, chart inner ring, planet rim.                |
| Medium      | `2u`   | structure          | Chart outer ring, sign ticks, combust shockwave.                             |
| Heavy       | `3u`   | under attention    | Interaction ring, active aspect line, propagation pulse, combust ripple.     |
| Extra heavy | `4u`   | the Health arc | The arc alone.                                                              |

Four rungs, a unit apart, which at the chart's render size is about 0.67px per step.
Half-unit steps were tried and draw distinctions the surface cannot express.

Extra heavy has exactly one client on purpose.
The Health arc carries more than any other single mark on the chart — a planet’s Stamina, its current Health and the projected change — so it outranks even the marks that are merely under attention.
A rung with one client is how the previous scale rotted, so if this one stays alone indefinitely it is worth folding back into Heavy rather than keeping a gradation nothing uses.

Mixing weights inside a single drawn element is forbidden.
A node ring is one weight.
A glyph is one weight.
Variation across elements builds the hierarchy; variation within an element makes the work look amateur.

---

## 4. Proportion Scale

The drawn forms relate to each other through a small set of ratios.
Like the stroke scale, this exists so that two renderers drawing the same artifact — the client and the onchain SVG — don't drift.

The ratios live in `client/src/svg/viewbox.ts`, in units of the chart's `20 20 960 960` viewBox, and the onchain renderer mirrors them.
The outer ring stays centred at `(500, 500)` with radius 480 and fills the viewport; spacing around a chart belongs to its container.
The Prince artwork uses a separate 800×1000 coordinate space; its spandrels and star geometry are described in [nft.md](nft.md), "Star-field geometry".
Aspect lines begin and end at the planet's edge, not its center.

The map and encounter screens use proportionally derived versions of the same ratios.
A node on the map is the same visual object as a planet on the chart, sized for its container.

The point: a player who holds a screenshot of the map next to a screenshot of an encounter should immediately see they are the same hand drawing the same world.

---

## 5. Color Rules

### Planetary palette

The planets use the Golden Dawn's [Queen scale](../research/astrology/kabbalah-hermetic-notes.md#colors) for the seven planetary paths in *Liber 777*, Table I, column XVI.
`PASTEL_SOFTNESS` in [palette.ts](../../client/src/svg/palette.ts) adjusts the colors in OKLCH, with the following disc colors at the default of 50.

| Planet | Queen scale | Disc |
| --- | --- | --- |
| Moon | Silver | `#BEC4CE` |
| Mercury | Purple | `#BB90DB` |
| Venus | Sky blue | `#8AD0EF` |
| Sun | Gold yellow | `#E8BA52` |
| Mars | Red | `#E7767B` |
| Jupiter | Blue | `#648DDF` |
| Saturn | Black | `#09090D` |

The Sun is a richer gold than Light, and the Moon a darker silver than Health.
[Saturn](../../img/screenshots/saturn-reveal.webp) has a pewter rim, glyph, halo and name (`#B2B2C4`) so its black disc stands out against Void.
Both of Saturn's colors stay fixed as softness changes.
When Saturn goes dark, its rim fades and the disc takes the same burnt brown as the other planets.
Transitions between planets should feel like shifts in light — dawn to dusk, season to season.

<details>
<summary>Earlier planetary color studies</summary>

| Planet | Colors | | |
|--------|--------|---|---|
| **Sun** | ![](swatches/sun-gold.svg) Gold `#FFD700` | ![](swatches/sun-warmwhite.svg) Warm White `#FFF5CC` | |
| **Moon** | ![](swatches/moon-silver.svg) Silver `#C0C0C0` | ![](swatches/moon-paleblue.svg) Pale Blue `#B0C4DE` | |
| **Mercury** | ![](swatches/mercury-greygreen.svg) Grey-Green `#A8B5A2` | ![](swatches/mercury-quicksilver.svg) Quicksilver `#D4D4D4` | |
| **Venus** | ![](swatches/venus-copper.svg) Copper `#B87333` | ![](swatches/venus-rose.svg) Rose `#E8A0BF` | ![](swatches/venus-softgreen.svg) Soft Green `#8FBC8F` |
| **Mars** | ![](swatches/mars-red.svg) Red `#CD2626` | ![](swatches/mars-iron.svg) Iron `#5C4033` | |
| **Jupiter** | ![](swatches/jupiter-deepblue.svg) Deep Blue `#1B3F8B` | ![](swatches/jupiter-royalpurple.svg) Royal Purple `#4B0082` | |
| **Saturn** | ![](swatches/saturn-leadgrey.svg) Lead Grey `#6B6B6B` | ![](swatches/saturn-darkearth.svg) Dark Earth `#3B2F2F` | ![](swatches/saturn-black.svg) Black `#1A1A1A` |

</details>

### Elemental glyphs

| Stat | Element | Triangle | Color |
| --- | --- | --- | --- |
| Healing | Water | Down | Deep periwinkle `#9094FF` |
| Damage | Fire | Up | Apricot `#F0A477` |
| Stamina | Earth | Down with a bar | Olive `#99A665` |
| Fortune | Air | Up with a bar | Pale yellow `#F7ECA8` |

Each stat’s name, glyph and signed amount share its elemental color.
The triangles are the [chymical characters](../research/astrology/kabbalah-hermetic-notes.md#the-element-triangles) for the four elements, and the colors start from their paths in the King scale.
Deep periwinkle pairs with apricot and keeps Healing distinct from the blues of Venus and Jupiter.
In the [Heal preview](../../img/screenshots/healing-preview.webp), the corona and the projected gain on the Health arc take that periwinkle.
Apricot keeps Damage distinct from red aspect lines and ember warnings.
In the [planet panel](screens.md#361-planet-panel-and-study-annotations), the temporary +12 beside Healing and Damage takes Fortune’s pale yellow.
The disclosure triangle, epithet and study text use bone.
[House responses](screens.md#32-narrative-layout-asymmetric) show the signed amount and glyph alone.

Health uses silver `#EAF0FE` for its arc, glyph and text.
The glyph shows a dot inside an open arc.
Light uses pale gold `#F4D392`, the same color as the chart rings and ticks.

### Neutrals

The palette is supplemented by a four-step neutral scale, used for backgrounds, text, and inert chrome:

- **Void:** `#0B0A0F` — deep ground, near-black with a faint indigo cast.
  The default canvas.
- **Smoke:** `#2A2730` — secondary ground for layered surfaces.
- **Bone:** `#E8E2D4` — primary text, light strokes against dark.
- **Mist:** `#9A95A0` — secondary text, subheadings, inactive elements.

Neutrals are warm-cool balanced toward the cool side so they sit cleanly against any planetary tint.
They never compete.

### Solid vs gradient

- **Solid fills** are the default.
  Most marks are solid.
- **Radial gradients** are permitted on planet halos, star glows, and the ambient screen tint, and run from a single color at the center to transparent at the edge — never from one palette color to another.
  The halo normally uses the planet's primary color.
  On a successful [Fortune](../mechanics/mechanics.md#113-fortune) roll, the rim, halo and glyph take the same pale yellow as Fortune's Air triangle.
  The disc keeps its own color.
  The pulse behind a planet taking a hit uses the color of Fire or Water.
  [NFT stars](nft.md#radius-and-brightness) have warm white cores and soft bone halos.
- **Linear gradients** are forbidden.
  They read as digital and break the painterly register.
- **Mesh gradients** (SVG2) are forbidden until SVG2 support is universal.
  Approximate with layered radial gradients if needed.

### The surface's planet (ambient tint)

The screen receives an ambient tint in one planet's primary color, a full-canvas radial gradient composited over `Void`, not under it.
The tint is the place, not the event: it belongs to whichever planet owns the surface, and it does not follow the turn.

- **Encounter, relational and narrative alike:** the encounter's **ruler** ([mechanics.md §11](../mechanics/mechanics.md#11-encounter--map--run-flow)) supplies the colour and the theme.
  The other's acting planet is not repeated here; the sentence, the corona and the resolution flashes already carry it ([screens.md §3.7](screens.md#37-chrome)).
- **Map:** the ruler of the node the player stands on, so the encounter's tint carries back to the map.
- **Title:** neutral.

The opacity and the shift between tints live in `tokens.css` and `motion.css`; the shift is slow enough to feel like the light changing in a room.

Rejected: tinting relational encounters by the other's acting planet, which was the rule until the ruler existed.
It gave each turn a mood, but it set the room's colour against the score's theme and re-stated a fact the chart already carries three times.

### Aspect, valence, and warning color

Three orthogonal signals share the chart and must read apart:

- **Aspect mood** — the resting aspect graph and its propagation pulse are colored by harmony/tension, not by planet: **green** (`#8FBC8F`) for harmonious (trine, sextile, conjunction), **red** (`#E15555`) for tense (square, opposition).
  The astrological convention.
  The whole web renders at one opacity; **stroke weight, not opacity, carries the rest→active distinction** — a line steps from Light at rest to Heavy when hovered, selected, or propagating (§3), the same weight the propagation pulse rides.
  The tension red is kept luminant rather than deep-saturated on purpose: a dark, saturated red artifacts badly under social-media video chroma subsampling, where a light red survives.
  The propagation pulse brightens that same line briefly (§7); it does not crossfade or travel planet hues.
- **Effect polarity (Damage/Heal)** — the action buttons, projected span on the Health arc and interaction ring share Fire for Damage and Water for Heal.
  The ring is **mist** until a verb is determined for its planet — the opponent's precommit, or the player's action preview — and takes the verb's colour then, the same grammar as the arc inside it.
  Mist keeps the interaction ring distinct from the silver Health arc even at full Health.
  A dimmer ring does not weaken the invite, because the breath is what marks the tappable (§7), not the brightness.
  It does not carry the planet's own colour: the disc, the glyph and the halo already state identity three times, so the ring's hue was decoration, and spending it on the verb is what lets a precommit read at its source rather than only through its consequences on the other chart.

  **The corona.**
  An acting planet — the opponent's precommitted actor, or the player's own while an action is hovered or focused — carries its verb as streamers: radial line segments beginning just outside the interaction ring, in the verb's colour.
  Colour alone was not enough to separate the two verbs at a glance, so they differ in silhouette as well, on the reference's own logic — a real corona is irregular and long-streamered at solar maximum, smooth and symmetric at minimum.
  **Damage flares:** fewer rays, reaching well past the halo, alternate ones falling short so the outline breaks up.
  **Heal gathers:** more rays, all equal, hugging the rim.
  The two sit one stroke rung apart, so the weight difference survives while both stay present; the counts, reach and caps live in `chart-style.ts`.
  Radial segments were the one primitive still free around a planet — the filled circle is the disc, a complete circle is the interaction ring, a partial arc is Health, a gradient bloom is identity, an expanding circle is combustion.
  They cannot be misread as aspect lines, which always span planet to planet; a streamer terminates in empty space.
  Unlike the arc and the ring the corona is exempt from the cluster radius budget, because only one planet per chart is ever acting — it may overlap a neighbour, since there is only ever one.

  **The corona turns; it does not breathe.**
  The breath is the invite's language (§7: a slow breath is what marks the tappable), and an acting planet has already been committed to — a breathing corona would ask for a tap on a decision already made.
  It rotates instead, the two verbs in opposite directions at different periods, which is a channel that costs nothing.
  Symmetry is no obstacle to that: a wheel with evenly spaced spokes is plainly rotating, since motion is perceived directly rather than by comparing one configuration with the next.
  So Heal's fringe can stay perfectly even and still visibly turn, and the even-versus-ragged silhouette survives as the verb distinction.

  Rejected: an annular **wash** under the streamers — a gradient ring, transparent at the centre, which is what a corona physically is.
  It read well and degraded better than the rays do (a streamer is a third of a pixel wide on a phone; a gradient has no minimum feature size), but it was a second glow around a planet that already has one, and the streamers alone are the more distinctive mark.
  If the corona ever proves too faint at small sizes, this is the thing to bring back.

  Rejected: colouring the acting planet's *halo* by verb instead.
  Recoloring the bloom obscures the acting planet's identity and does little when the planet and verb share a hue, as Mars and Damage do.

  **The incoming mark.**
  The same corona again, at the wheel's centre, around the magnitude arriving rather than around a planet, with no halo.
  The magnitude is a count of rings, one per 12 points, filling inward from the interaction ring's radius: a 12 is the bare ring and a 72 fills the disc.
  The outer ring is fixed, so the mark keeps one footprint whatever arrives and its density is the magnitude.
  It sits at the centre because until the player commits the action has no target — `resolveTurn` lands it on whichever planet is sent — so "60 of Heal is coming" is a fact about the whole chart and not about anything in it.
  That is one rule rather than two: the corona is the verb wherever it appears, the source when it surrounds a disc and the destination when it surrounds nothing, and no planet ever sits at the centre for the two readings to collide.
  Both charts carry it, on different clocks.
  Yours is live from the top of the turn, since their precommit is already drawn and its magnitude already fixed; theirs waits for an indicated verb, because until then your own outgoing amount is not determined and a number would assert a decision you have not made.
  Both stay visible through resolution.
  The compact panel leaves room for planet glyphs and incoming rings first, then for the rays around the rings.
- **Combust warning** — combustion is on the table for this planet this turn.
  The same ember marks the combustion itself, in the flash and rings that play when it happens (§7).
  When the projected action would close the Health arc, its remaining span turns bright ember red (`COMBUST_WARNING`) and a dot marks the anchor at six o'clock.
  The dot distinguishes combustion from ordinary Damage even without color.
  The projected loss stops at zero Health, so a planet that dies can show a *shorter* mark than one that survives.

Rejected: coloring the lines by the two connected planets' own hues (primary for trine, secondary for square, a band traveling along the line).
It was tried and read muddy — planet hues already carry identity on the glyphs, and doubling them onto the lines blurred mood.
Mood lives in red/green; identity stays on the glyphs.

---

## 6. Typography

Four faces, each with one job.
No more.
All four are self-hosted; the family tokens live in `client/src/style/tokens.css`.
No face is loaded in italic, and the client does not synthesize a slant.

### Prose and buttons: Alegreya

For the moments where the world is speaking: the encounter openings, the narrative scenes, the primer and the codex, the planet introductions.
Also the instruction line, the figures in the readouts, the buttons (Begin, Continue, Title Screen, Heal, Damage), the headings on the guide's notes, and the sign names around the chart.

- **Weight:** 400 (Regular) for body; 500 (Medium) and 600 (SemiBold) for headings and readouts.
  The file carries every weight from 400 to 900.
- **Color:** `Bone` on dark; `Smoke` on light.
  Never on a planetary color directly — prose rests in a tinted but neutral field.
  A planet's name may take the planet's colour where it stands for the planet (the sentence, the ruler readout).
- Sizes and tracking are set per surface in the client's stylesheets.

### Titles and labels: Almendra SC

For the wordmark, the titles of panels and cards, and the eyebrows (Self, Other, Light, Ruler).

- **Weight:** 400 (Regular) only.
- The eyebrows are written in mixed case and take the face's own small capitals, with no `text-transform`; sizes in the stylesheets.

### Diagram lettering: Cormorant Garamond

For the numerals and glyphs drawn inside the chart and the other diagrams; the sign names are the exception, in Alegreya.
A high-contrast Garamond revival with Italian Renaissance bones.
The diagrams keep this face so their glyphs hold the positions they were drawn to.

- **Weight:** 400 (Regular) to 600 (SemiBold).

### Developer controls: Inter

For the developer controls only.
No text the player reads is set in Inter.

- **Weight:** 400 (Regular) and 500 (Medium).

### Forbidden moves

- No typeface other than these four.
  No "ornamental" fonts for sign names.
  The signs are glyphs, not letters.
- No all-caps display type.
  The world speaks in sentences.
- No drop caps.
  Affectation that doesn't earn its weight.
- No text on a planetary color.
  Text rests on neutral.
- Avoid blockbuster game-UI text registers — no "+3 PERMISSION", "Level Up!", or HP-bar flourishes.
  Restrained functional chrome (a Light readout, the turn dots) is permitted where it does necessary work; see [screens.md §3.7](screens.md#37-chrome).

---

## 7. Motion Language

Animation is part of the symbolic vocabulary.

### One clock

Every ambient pulse rides one shared breath (`--breath` in `client/src/style/motion.css`); there is never a second rhythm.
The named motions — the encounter opening, propagation along an aspect, combustion, the tint shift, the invite breath — and their easings live in that file beside their keyframes, each with a line on what it is for.
Durations that pace a turn and the mint live in `client/src/svg/timings.ts`, which writes the ones CSS needs; the rest stay beside their keyframes.

### The next click is always legible

At any moment it should be obvious what the player can — or should — activate next.
The signal is motion: every ambient glow is static, so a slow breath (the invite) marks available controls.
It is one grammar everywhere — a breathing ring on a planet or map node, a breathing verb in the stats panel.
Hover or keyboard focus makes a ring steady and previews determined consequences.
On the map, hover or focus highlights the route to the node.
Activating the node commits travel.
Planet inspection stays selected while the player reaches its actions.
Narrative targeting marks the eligible planets.
One activation executes a fully specified action, without an arming pulse or a repeated confirmation.
Stillness remains the default for unavailable controls.
While a click is waited on, the half of the screen it is not in sits at reduced brightness (`--dim-brightness` in `client/src/style/tokens.css`).
The dimmed half stays dimmed under the pointer, and returns to full under keyboard focus.
Nothing dims while no click is waited on, and the chrome above and below the charts never dims.

Hover and keyboard focus carry previews, and focus remains visible.
On the Prince card and in the planet panel, a gold underline identifies clickable text on hover or keyboard focus.
Cards and guides use a 22px close circle with a 44px touch target on mobile.

### Relational turn composition

In a relational turn the two charts resolve **sequentially** ([mechanics.md §6](../mechanics/mechanics.md#6-direct-resolution)): when the player commits, the player's chart lights up first — the opponent's announced action landing on it and propagating through its web — then, after a short pause, the opponent's chart resolves the player's action.
Watching one chart at a time keeps the two readable and lets a combust on the player's chart visibly preempt the player's action.
A turn's playback runs a little over two seconds with no propagation and half a second more for each propagation step, intentionally long enough to mask a Starknet transaction confirmation while preserving visual energy.

**Aspect propagation is the visual climax of each turn.**
When an effect travels along an aspect line, the player should *see* it travel; when a hard aspect inverts it, the colour that arrives is the other valence.
The chart is a living system, and the propagation is its heartbeat.

Combustion is the loudest event on the chart, whether it happens during a turn or in a house.
An ember flash spreads from the planet over its wheel, the wheel shakes, two ember rings expand from the planet, and the planet falls to ash.
It has its own sound ([music.md](music.md)).
Only the wheel that owns the planet flashes and shakes, so in an encounter it is clear whose planet went.

Narrative encounters do not use propagation animations.
Resolution applies plain state-change flashes on affected planets — see [screens.md §3.5](screens.md#35-visual-climax).

### What does not animate

The chart wheel itself, at rest, does not animate.
No drifting, no breathing, no idle motion on any element that isn't currently tappable or active.
Stillness is a default state.

The cursor does not pulse.
Chrome that merely informs does not glow.
Inactive planets do not shimmer.
The world is calm until it asks for a decision — the invite breath (above) is that ask, and it is the only motion granted to a resting element.

### Forbidden motions

- Parallax.
  The world is a diagram, not a stage.
- Particle effects.
  No drifting dust, no sparkles, no ambient glitter.
- Camera shake.
- Spring-overshoot easing.
  No bouncy UI.
  The motion register is meditative, not playful.
- Any motion that loops faster than the breath.
  The breath is the fastest sustained beat in the game.
  Anything faster reads as digital.

---

## 8. Negative Space

The frame is mostly empty.
This is a design rule, not an aesthetic preference.

- At least 50% of the encounter screen is `Void` (or tinted Void) at rest.
- The chart wheel has its own breathing room: chrome may enter the empty corners of the wheel's square box, never the ring.
- Prose is always set against empty ground, never overlaid on the chart.
- The map screen reads as a diagram with air around it.
  Pillar columns do not extend to the edges.

When in doubt, remove something.
The af Klint and Jodorowsky references derive much of their authority from how much they leave out.

---

## 9. Layering

There are five visual layers.
Anything drawn must declare which one it lives on.

1. **Void.**
   The background.
   Tinted by the surface's planet.
2. **Field.**
   Faint background structure — sign divisions, distant pillar lines, grid hairlines.
   Hairline weight, low opacity.
3. **Diagram.**
   The chart, the map, the aspect graph.
   Light to Regular weight.
   The game's primary visual layer.
4. **Active.**
   The currently activating elements — pulsing planet, propagating aspect, glowing node.
   Medium weight.
   Carries the player's attention.
5. **Word.**
   Text and glyphs that name things.
   Always topmost.

Layers do not blend.
An Active element in front of Diagram is opaque against it; we do not see the diagram through the active element.
Transparency lives only in halos and tint.

---

## 10. The Map's Visual Treatment

The Sephirot-like map ([map.md](../mechanics/map.md)) gets specific treatment because it has a tendency to render badly — diagrammatic graphs are easy to make ugly.

The map should feel like a diagram of emanation — something flowing downward from unity into multiplicity, or upward from matter toward spirit, depending on which direction the player reads it.
Occasionally the generation produces something very close to the actual Sephirot; deniably so.

- Nodes are circles at planet-glyph proportions, drawn at Regular weight.
- Edges are Light weight at rest, Medium when traversed, Hairline when out of reach.
- Draw the twelve-pointed star and the house coin’s six-petaled rosette in Void on a Mist disc.
  On arrival the disc takes the ruler’s primary color while the lines stay Void.
  The rosette’s circles expand to form a rim around the house numeral.
- The map is centered and never fills its container — at least 15% of the container's width is margin on each side.
- The pattern's symmetry (or asymmetry) is preserved by the rendering.
  We do not "compose" the layout post-generation.

The map's rare canonical-Sephirot pattern ([map.md §2](../mechanics/map.md#2-topology-grammar)) is rendered the same way as any other pattern.
No special highlighting.
The recognition is the player's, not the client's.

What each node shows, and how its temporal state is graded, is in [screens.md §4.2](screens.md#42-nodes).

---

## 11. The Chart's Visual Treatment

The natal chart is the game's central drawing — the visual ground, not a menu.

- Twelve sign divisions inscribed on the outer ring, hairline weight.
- Sign glyphs at the outer edge, sized at one-half the planet glyph radius.
- Whole-sign houses are intended to show as faint Field-layer wedges, never as lines crossing the chart center.
  The wedges are not drawn yet; they are a prerequisite for marking encountered houses on the chart ([#32](https://github.com/kronosapiens/SpacePrince/issues/32)).
- Planets sit at their sign's mid-point on the inner ring, not at degree-precise positions (per [chart.md §2](../mechanics/chart.md#2-canonical-chart-state) — we don't persist longitudes for gameplay).
- Where planets sit inside a sign follows three rules, not per-case tuning.
  **One pitch:** no two planets in the chart sit closer than the interaction ring's real footprint at the peak of its breath, stroke included — the spacing floor is set by what is drawn, not by the disc.
  **One rim:** every arrangement puts its outermost planet at the same radius, so the band reads as one ring whatever each sign happens to hold, and that radius is the largest the inner ring allows.
  **Two planets to an angular tier:** a third on the same arc consumes almost the whole 30° wedge and leaves nothing for the gap to the next sign, so the cap is structural rather than a tuned number.
  Tiers are spaced one pitch apart radially, so radial neighbours are spaced like angular ones.
- Arrangements are regular wherever a regular shape exists — three planets form an equilateral triangle, four a rhombus of two equilateral triangles — and the shapes are solved for rather than eyeballed.
  The angular offset and the inner radii are one relationship: move either and the other has to be re-solved, or the shape goes lopsided.
- Planets sharing a sign must sit closer to each other than to a planet in the next sign.
  A wedge is 30° and a same-sign pair straddles its mid-point symmetrically, so the offset that separates the pair is the same offset that closes the gap to the neighbouring sign: it has to stay under a quarter of the wedge, or the chart groups planets across a boundary more tightly than within one, which is backwards from what the chart exists to show.
  The ordering is what the rule guarantees; the margin it can buy is under a fifth either way, which is not enough to read as grouping on its own.
  *Deferred:* drawing the twelve boundaries inward across the planet band at Field weight, which is what would actually carry the read — the ticks mark the same divisions but sit out at the label band, far from where planets are placed.
  Built once and set aside; the spacing rules hold the ordering in the meantime.
- Aspect lines are drawn between planet glyph edges, never planet centers.
  This keeps the central area clear.
  They are visible at rest at Light weight — the player sees their internal web — and during an encounter each chart's own web lights as effects propagate through it.
- Combusted planets dim; Health reads on the arc ([screens.md §3.5.1](screens.md#351-the-health-arc)), never as a number beside the glyph.
- The ascendant is marked by a single radial line from inner ring to outer ring at the rising sign's leading edge.
  Light weight.
- The chart has no "front" — it does not rotate to put any sign at the top.
  The conventional 1st-house-on-the-left orientation is preserved.
- The Field substrate's two halves sit at different scales: the slowly rotating hexagram stops short of the band where planets sit, while the vesica keeps its full radius as a soft echo of the inner ring.
  The hexagram is straight chords, the same primitive the aspect web is made of, so at rim scale only opacity separated the two; pulled inward, scale does.
  It is also the half that moves — a vertex at full radius travels the whole circumference each turn, and motion at the edge of a reading zone is what pulls the eye.
  The vesica has neither problem: nothing else in the chart is drawn as arcs, and its circles are offset only slightly from centre, so rotating them barely moves them.
  How far in the hexagram comes is a judgement rather than a derivation — the vesica offers no landmark inside its own closest approach to centre — and it is set small enough that the star reads as a mark at the middle of the wheel rather than as structure spanning it.
  Planets stacked deep in one sign are placed inward, and the innermost of those do cross the hexagram; that is accepted, since a planet placed that deep sits in open space anyway.
  The two halves turn in opposite directions, so the ground reads as layers rather than as one rigid object.
  They share a single period: two periods would beat against each other, and a beat is a second rhythm however it is labelled.
  This is affordable only because the halves no longer intersect — at any size where they crossed, opposing them would set the star's points sweeping through the arcs at double the relative rate, which shimmers.
  *Rejected:* collapsing the vesica along with the hexagram, which leaves the band between the two dead.
  *Rejected:* sizing the hexagram so one star vertex lands on each sign tick, which is what full radius bought.
  The rotation already spends that alignment — it is true for an instant every ten seconds and false through the rest of the turn.

A chart that is rendered at rest, with no encounter active, should feel like a Hilma af Klint diagram — symmetrical enough to read as a complete object, asymmetric enough in its planet placements to read as *this player's* chart and no one else's.

---

## 12. What the Client Must Never Do (Visual)

The visual rules that pair with the felt ones in [intent.md](../intent.md).

- **Never use raster art.**
  Including for backgrounds, including for "atmospheric textures."
  If it's not vector, it doesn't ship.
- **Never simulate paper, parchment, or canvas.**
  No grain, no fiber, no paper-edge effects.
  The world is a clean drawing, not a faux artifact.
- **Never use stock symbols or icons** beyond the astrological and elemental glyphs.
  Standard Unicode astrological characters (planets, signs) are acceptable.
  No Material Icons, no Font Awesome, no decorative icon sets.
- **Never break the layer hierarchy.**
  Word never sits behind Diagram.
  Active never sits behind Field.
  The order is the order.
- **Never animate at rest.**
  Stillness is a state, not an absence of state.
- **Never introduce a color outside the palette plus neutrals.**
  Including for "just this one error state."
- **Never use a typeface outside the four specified faces.**
  Including for "just this one tooltip."

---

## 13. Layout and Viewport

The client targets **desktop as canonical** — the surface where design decisions are validated and where the visual register is most fully expressed.
Mobile adaptation is deferred until demand warrants it.
Existing responsive layouts remain, but touch parity and future mobile layout needs do not constrain desktop interaction design.

### Design size

Layout, placement, and balance are judged at a 1440×900 window.
1280×720 is the floor: there the only requirement is that nothing the player needs is covered or cut off.
The styles tighten at 1399px wide or 850px tall and below (`client/src/style/tokens.css`), so the floor shows a different layout, not a smaller copy of the same one.

### Canonical (desktop / landscape)

- The encounter screen places the player's chart on the left and the right-hand slot (the other chart, or the narrative column) on the right.
  The two charts face each other horizontally.
- The map screen puts the diagram beside the chart with air around it; the instruction sits at the top, and Light with its button row at the bottom centre.
- Chart wheels render at full proportion per §11.

### Mobile portrait (deferred)

These earlier layout sketches can inform a later mobile client:

- The encounter screen stacks vertically: player's chart on top, the right-hand slot below.
  The "two charts face each other" framing translates from horizontal to vertical without semantic change.
- The map retains its diagrammatic shape but reduces in scale to fit the available width.
  Vertical scrolling is acceptable on the map; not in encounters.
- Chrome that sits above and below the wheels on desktop stacks with them on mobile, the fixed chrome first.

### Switching rule

Responsive layouts use orientation and viewport width, not user-agent strings.
Breakpoints can be tuned during desktop validation; a future mobile client can adapt layout and controls separately.

---

## 14. Open Questions

Things this document deliberately does not yet answer, listed so they don't get lost:

- **Accessibility.**
  Color is doing a lot of work in this style.
  A planet's identity is communicated by color before glyph.
  We need a parallel channel — probably texture-on-glyph or ARIA labels — so the game is playable without color discrimination.

---

## 15. Relationship to Other Specs

- [intent.md](../intent.md) — the audience, the felt qualities, and what the client must never do to the experience.
  This document is the visual operationalization.
- [screens.md](screens.md) — which screens exist and how they relate.
  This document specifies *how things look*; screens.md specifies *which surfaces exist*.
- [music.md](music.md) — the sonic vocabulary, which shares the planet-owns-the-surface rule (§5).
- [nft.md](nft.md) — the on-chain SVG generator.
  Style rules here apply to the NFT artifact too; the artifact and the client must look like the same object.
- [map.md](../mechanics/map.md) — topology and construction.
  §10 above covers map-specific rendering.
- [chart.md](../mechanics/chart.md) — chart computation.
  §11 above covers chart-specific rendering.
- [planets.md](../writing/planets.md) — the planetary archetypes the palette (§5) and the study glosses express.
