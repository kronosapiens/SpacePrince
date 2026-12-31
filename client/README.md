# Space Prince — Client

The client is a presentation-only browser app.
It reads game state, renders it as SVG, and writes new state when the player acts.
There is no wallet, no RPC, and no contract calls; production will run on Starknet, which is a separate project (`cairo/`).
Right now everything is local: state lives in `localStorage`, other charts are seeded real-ephemeris charts, and the focus is relational flow and chart readability.

The design references live in `docs/` (see [docs/README.md](../docs/README.md)).
`docs/mechanics/mechanics.md` describes the relational rules the resolvers implement; `docs/presentation/screens.md` and `style.md` describe the surfaces and the vocabulary they are drawn with.
This file describes the *implementation*: how the client is wired together and why.

## Stack

- React 18 + Vite 6 + TypeScript (strict + `noUncheckedIndexedAccess`)
- React Router 7: two game routes plus dev and gallery routes (below)
- Vitest: pure logic, reducers, and screen tests (`tests/`)
- `astronomy-engine` (Don Cross): real ephemeris for casting a chart
- Tone.js: the audio engine (`src/audio/`)
- pnpm: `pnpm dev`, `pnpm test`, `pnpm build`, `pnpm exec tsc -b --noEmit`

## Folder layout

Layers are listed lowest-first; each layer imports only from layers above it.

```
client/src/
  svg/                  Constants: palette, glyphs, viewBox geometry, stroke scale, chart/map/prince style tokens, the dev tuner
  game/                 Pure game logic: no React, no storage, no DOM
  data/                 Houses and their options, scenes, chorus passages, achievement IDs and categories
  copy/                 Interface text, explanations and flavor text
  astronomy/            astronomy-engine wrapper for casting
  audio/                Tone.js engine, themes, strike pitches, UI cues
  eval/                 Balance evaluator (see below)
  state/                The Prince store: reducer, provider, thunk hooks, persistence, dev settings, dev spawn
  components/           Reusable presentation pieces (Chart, MapDiagram, guides, info cards, animation hooks)
  screens/              Title, the play surface, encounter and map screens, dev index, gallery, token
  style/                Tokens, motion keyframes, layout, reset
  assets/               Static assets
  main.tsx              Mount + provider stack + router
  App.tsx               Route table
  routes.ts             Route constants
```

### Where to edit the writing

| Kind | Files |
| --- | --- |
| Interface | [Labels and instructions](src/copy/interface.ts), [house exchange prompts and terms](src/copy/exchanges.ts) |
| Exposition | [Guides, chart help, stat explanations and About](src/copy/exposition.ts), [signs, houses, dignity and sect](src/copy/placements.ts), [achievements](src/copy/achievements.ts), [Astral Codex](src/copy/codex.ts) |
| Flavor | [Primer, planetary epithets and encounter openings](src/copy/flavor.ts), [planet introductions](src/copy/planets.ts) |
| Narrative | [Scenes and responses by house](src/data/narrative/), [chorus passages by planet](src/data/chorus/) |

## Architectural decisions

### One store: the Prince owns its runs

There is one reducer at the app root, `princeReducer`, provided by `PrinceStoreProvider` (`state/PrinceStore.tsx`) and persisted under one `localStorage` key, `sp:prince:v7` (`state/prince.ts`).
The `Prince` holds identity, chart, lifetime relational encounter count, the achievement bitmap, and every run it has played; the active run is the tail of `runs` if and only if it is not over (`docs/mechanics/state.md`).
Keys from earlier prototype shapes (`sp:profile:v1`, `sp:run:v1`, `sp:prince:v1` through `v6`) are cleared on load; there is no migration, so a schema change wipes stored state until the game ships for real users.

Reducer actions: `mint`, `clear`, `setRelationalEncounters`, `incrementRelationalEncounters`, `startRun`, `commitRun`.
Run mutations land on the tail run through `commitRun`.
Hooks: `usePrince`, `usePrinceDispatch`, `useActiveRun`, and `useRunChart` (the chart as the active run sees it, with the run's stat gains applied through `runChart`).

### Reducers are pure; thunks quarantine impurity

A reducer is `(state, action) => state`: no RNG, no `Date.now()`, no storage reads, no input mutation.
Actions that adopt a resolved next state carry it pre-computed; the reducer just returns it.
All impure work (`resolveTurn`, seeds, RNG rolling) happens in the thunk hooks in `state/store-actions.ts`: `useStartRun`, `useEnterNode`, `useCommitTurn`, `useRolloverMap`, `useResetAll`.

This shape deliberately mirrors the eventual onchain flow.
Today: thunk computes the next run → dispatch → reducer adopts it → persistence effect.
Tomorrow: thunk submits a transaction → resolved chain state comes back → reducer adopts it.
The screens won't need to change.

### Persistence is an effect, not a call

The provider runs one effect: save the Prince when it changes, clear storage when it is null.
Screens never call `savePrince` or `clearPrince`; they dispatch actions, and persistence is reactive.
The run's in-memory event log (`Run.events`) is stripped on save.

Dev settings (`state/settings.ts`, key `sp:settings:v1`) are small and toggle-shaped: reveal all planets, force the next node to a narrative house or a relational encounter.

### Planetary chorus at encounter entry

`useEnterNode` applies development overrides, samples a fresh entry seed, and commits the initialized encounter through `enterNode`.
The map seed fixes the layout and encounter types.
For relational encounters the entry seed determines the ruler, the Other, both charts’ Fortune rolls and the opening move.
The Other’s Fortune bonuses apply before it chooses that move.
For narrative encounters the entry seed selects the house, whose natal sign determines the scene.
The run seed, map seed and node ID reproduce the response draw from the Prince's state on arrival.
The map records each visit so its color survives a reload or the reveal of a new planet.
The player carries current Health into each encounter and the Other starts at half of its maximum Health after map bonuses.
Tests and forecasts can inject an entry seed, while seeded evaluation retains its deterministic default draws.
The [chorus catalogue](src/data/chorus/index.ts) imports the seven [YAML files](src/data/chorus/) through `@rollup/plugin-yaml` in both Vite and Vitest.
The [sourcing record](../docs/research/chorus/README.md) lists editions and permissions.

The chorus is on by default in development and tests and off in production builds.
`PlaySurface` mounts an opening component keyed by encounter ID that reads `showChorus` from [the tuner](src/svg/tuning.ts).
With the chorus off, the encounter opens directly.
With it on, the component selects a random passage once and holds it in local UI state.
It renders `ChorusCard` before mounting `EncounterScreen`, so guides and automatic advancement wait for Continue.
The shared chart stays mounted with inspection disabled behind an opaque backdrop.
All dismissal paths discard the local passage without changing game state.
Reloading an encounter with the chorus enabled shows a newly selected card, including for an existing save or direct development spawn.
Ordinary rerenders and turn updates do not reopen it.
No passage or dismissal state is persisted, and no storage migration is needed.

### The game layer is framework-free

`src/game/` imports only from itself and `data/`, never from React, the store, or any screen.
The boundary lets the same logic be called from screens (via thunks), from tests, and from the evaluator.

Determinism has a deliberate boundary inside this layer:

- **Resolution is deterministic.**
  `resolveTurn` computes the whole turn from state; its only draw is the opponent's *next* precommit, from a per-(run, encounter, turn) seeded stream (`relationalTurnRng`), so an initialized encounter replays its subsequent turns.
  Each house preview and the committed choice use the same draw and resolver.
  This is the part that must match the Cairo implementation.
- **Edges are not.**
  Entity ids use `Date.now()` (`encounter.ts`, `turn.ts`), and a new run, map, or live entry samples `randomSeed()` (`rng.ts`, `Math.random`), the prototype's stand-in for the VRF.
  Live entry saves its initialized result; the run seed alone does not reconstruct those opening draws.
  These are the call sites that change for onchain parity.

Adding a new `Math.random()` or `Date.now()` inside resolution-path game code is a bug; pass RNG in.

Key modules:

- `turn.ts` shares `resolveExchange` between the preview and `resolveTurn`.
  A direct hit that takes its target to zero Health stops there.
  If the target stays lit, each connection carries its share of the full action.
  The Other acts first, so a player planet that goes dark cannot reply.
- `relational.ts` computes effective stats, the valence draw and direct exchange
- `projections.ts` converts the exchange into preview deltas and scoring beats
- `score.ts`: Light by the encounter's ruler (`RULER_RULES`)
- `combust.ts` tracks Health and planets going dark
- `crossing.ts` previews Restores, relinquishing gains and Release all
- `encounter.ts` initializes encounters and applies the Other's map bonuses
- `house-draw.ts` finds eligible targets and weights the response draw by occupant dignity
- `narrative.ts` prepares each house visit and resolves the chosen exchange
- `run.ts`: `beginRun`, map rollover, `isOver`
- `chart.ts` / `aspects.ts`: chart construction, the run chart with gains, aspect lookup
- `map-gen.ts` / `map-content.ts`: the Sephirot graph, encounter types and arrival draws
- `unlocks.ts`: the Macrobian threshold ladder
- `light-scale.ts`: star radius and opacity from Light

### The surface is derived from state, not the URL

The game runs at two routes (`routes.ts`): `/` is the Title, and `/play` is one state-derived surface (`screens/PlaySurface.tsx`) that shows casting, the map, or the encounter as a pure function of the active run.
`run.encounter` is the single source of truth for whether an encounter is in flight; screens narrow it rather than taking it as a separate prop that could drift.
Refresh during play resumes from the same state.
Onchain, `/play` gains a `?prince=` parameter resolved against chain; the surface layer is unchanged.

Other routes: `/__index` (the dev index), `/gallery` (the design gallery), and `/token` (the Prince artwork).

### Dev tooling spawns real games

There is no separate dev state.
`state/dev-spawn.ts` builds a real `Prince`, with a tail run and an encounter where relevant, positioned at a chosen screen (map, relational, narrative, end) and mints it into the store; "Regenerate" re-rolls a fresh real game at the same screen.
The dev console (`d` in the running client; `components/DevConsole.tsx`) hosts the tuner (`svg/tuning.ts`), whose defaults are the committed tokens, so it is an override layer and never a second source of truth.
Dev chrome ships in production builds too, hidden until **Dev mode** is turned on in the settings menu, and is driven by the dev settings above.

### Animation is an overlay, not a state machine

Relational animations are choreographed by `components/useRelationalAnimation.ts`.
The hook owns animation state and a list of timeouts, with `start(...)` and `skip()`; cleanup on unmount is built in.
At commit the screen captures the pre-dispatch run and encounter, then calls `start(...)` with the resolver's `TurnLogEntry`; the hook seeds animation state with the previous values and schedules timeouts toward the resolved state.
While `animation` is non-null the screen reads display values from it; when it becomes null the screen falls back to the live run and encounter, which by then reflect the resolved turn.
The store always holds the truth; animation only controls what the player sees and when.

Per-planet visual tells are flag maps on animation state (`actionPulse`, `effectPlanets`, `combustingPlanets`), read by `Chart.tsx` and translated into CSS class toggles; keyframes live in `style/motion.css`.
`useEncounterAdvance.ts` advances a settled encounter after a pause, with tap to skip.
`PropagationLine` is RAF-driven gradient travel along a `<line>`.

## Known gaps and watch points

- **`Chart.tsx` is the one large file.** It is cohesive (one surface with its geometry, colour math, and subcomponents), but it is where complexity concentrates.
- **No schema migration.** Storage changes wipe saved state; the dev index has a reset.
- **Determinism edges** (ids, seeds) listed above must be revisited for Starknet integration.

## Conventions

Working rules live in the root `CLAUDE.md`, and the design references in `docs/`.
Use one sentence per line in Markdown, keep [player-facing text](#where-to-edit-the-writing) in the client and put visual values in their token files.
Leave wallet and contract calls out unless requested.

## Balance evaluation

Start with the [balance objectives and evaluation method](../docs/evaluation.md).
Use `pnpm eval:goals --out eval-results/before` for routine balance comparisons on full charts.
Each of four encounter strategies plays all combinations of Rush or Explore, Save or Restore, and Skip or Train.
Add `--quick` for a small sample.
Reserve `--new-prince` for a separate study of the opening and planet reveals.
After a rule change, repeat with the same settings and `--out eval-results/after`.
Run `pnpm eval:compare eval-results/before eval-results/after` to compare the saved results.

### Diagnostic batches and replays

Use `pnpm eval:balance` to investigate individual decisions with the game resolvers, seeded charts and runs, and separate randomness for strategy choices.
The default strategies are `random`, `survival` and `light`.
All strategies buy full Restores for the planet missing the most Health and keep their gains until Crossing VII.

This example compares immediate defense with two-turn planning on routes that favor relational encounters.

```sh
pnpm eval:balance --seed 20261028 --charts 5 --runs 2 --strategies relational-immediate,relational-two-turn --out eval-results/planning
```

`narrative-immediate` provides a narrative-preferring control with the same immediate decisions.
`capacity-12` and `two-turn-capacity-12` allow up to 12 less remaining capacity for additional Light while preserving the best available survival and lit-planet measures.
They use the same route forecasts as `survival`.
`two-turn-survival` uses those forecasts with no score allowance.
Planning enumerates possible future announcements without inspecting live future draws.

`aggressive` always sends Damage to leave the Other with the most tension.
`light-encounters` favors immediate Light among choices that keep the run going.
Both use the house choices and route priorities of `survival`, forecasting encounters with their own actions.
The standard `eval:goals` study shares the Damage rule of `aggressive` and tests shortest and longest paths to each Crossing.

Use `--starting-encounters 0` to evaluate a first run with actual planet reveals, opening on the fixed first map as the game does.
The count includes only resolved relational encounters.
Each trial starts independently at the selected lifetime count.
Omit the option to start with all seven planets revealed.
Clearing a relational encounter advances lifetime progress before checking for failure, including a new planet rescuing an otherwise combusted roster.
Programmatic callers can pass a run's final lifetime count into the next `runTrial` call.

Outputs include configuration, source revision and working-tree patch, run summaries, and paired comparisons with intervals resampled by chart.
The report tracks tension created and eased during turns, planet losses and reveals.
Regenerate a full record with the replay ID from the report, supplying the same starting count when used.

```sh
pnpm -s eval:balance --replay 2055682650:434033617:aggressive:0 --starting-encounters 0
```

### Narrative catalogue review

Inspect all 144 house scenes in nine fixed chart and resource states.

```sh
pnpm exec vite-node scripts/eval-narrative-catalogue.ts --menus-only
```

Open `eval-results/narrative-menus/menus.md` for the text and base terms of each exchange.
`menus.jsonl` lists the legal selections and outcomes for the responses drawn in each state.
`scenes.json` and `rows.json` hold the scenes and the twelve sets of house offers.

Omit `--menus-only` to include 720 runs with the diagnostic strategies `random`, `survival` and `light`.
Master seed `20261022` supplies two charts per rising sign and five games per chart at starting encounter counts 0 and 32.
To compare two versions, run the script on each with a separate `--out` directory and read the results side by side.

`config.json` records the sample and named states.
`source.diff` captures uncommitted client changes.
Each starting count has a run log with route alternatives, a report and house visits by strategy.

## Verification

- `pnpm exec tsc -b --noEmit`: typecheck
- `pnpm test`: Vitest (game logic, reducers, screens)
- Play through Title → cast a chart → Map → Encounter (relational and narrative) → end of run → Title Screen → Begin.
- From Settings → Inspect Chart, open a sign, select its house and follow a planet name.
  Close the reading and check that focus returns to the sign.
  Hover over an unearned triangle and check that only its outline lights up.
  Select it to see its glyph, name, category, condition and earned status.
  Save an SVG and a PNG and compare them with the [artwork](../docs/presentation/nft.md#downloads).
- The dev index's reset clears the store; refresh during an encounter resumes from the same state
