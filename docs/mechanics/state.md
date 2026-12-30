# State Model

The maintained description of the intended onchain shapes for the chart and all game state.
This document defines the *shapes*; the prose references define the *rules*.

The TypeScript prototype (`client/src/game/types.ts`) is the implemented shape.
It is wider than what is described here — presentation and history fields the client needs now — and it is where field names are read today.
The Cairo contract storage is the eventual home.
When the prototype and this document drift, reconcile deliberately: the prototype carries what the client needs, this document what the contract will store.
Other references point here for field shapes rather than redefining them.

Because the target is onchain, structures are specified explicitly — field widths where size is load-bearing, and a clear line between what is stored, derived, and evented.

## Structures

```cairo
Prince {
  position:      Position,       -- birth lat/lon/dob; the uniqueness key (one Prince per quantized position)
  chart:         Chart,          -- memoized at mint: f(position) via compute_chart, stored to avoid re-running the ephemeris
  numRelationalEncounters: u8,             -- cumulative lifetime relational encounters (saturating; only needs to reach 32); determines which planets are revealed (MECHANICS §11.1)
  achievements:  u64,            -- earned marks, bit 0 for mark 1 through bit 23 for mark 24 (MECHANICS §11.2)
  runs:          Array<Run>,     -- every run this Prince has played; the star-field derives from runs[].light
  -- ERC-721 standard fields (token id, ownerOf, approvals) come from the token base and are not re-listed here.
}

Position {                       -- packs into one felt: 16 + 16 + 32 = 64 bits
  lat: u16,                      -- (latitude  + 90)  * 100  -> 0..18000   (0.01° resolution)
  lon: u16,                      -- (longitude + 180) * 100  -> 0..36000   (0.01° resolution)
  dob: u32,                      -- birth instant in 5-minute buckets from a fixed epoch (~40k-year range)
  -- The grid is 5-minute buckets and 0.01° (chart.md, "Identity grid and chart twins").
}

Chart {
  placements: u32,               -- 7 planets × 4 bits (sign, 1 of 12) + 4 bits ascendant sign = 32 bits
}

Run {
  seed:          felt252,        -- one VRF request at run start; seeds all previewable map structure + gives between-run variety
  light:         u64,            -- cumulative Light; the run's permanent record (one star). Stays in storage — the onchain SVG reads it
  state:         u64,            -- per-planet run state: 7 × u9 tension = 63 bits; combustion is derived, not stored (MECHANICS §10)
  gains:         Gains,          -- per-planet changes to Stamina, Healing, Damage and Fortune in 12-point steps, zero at run start (ENCOUNTERS §3)
  map:           Map,            -- the current map only; past maps are emitted as events, not stored
  mapsCompleted: u3,             -- maps finished this run, 0..7; the run ends at 7 (completion, MECHANICS §11)
  achievementProgress: AchievementProgress,  -- active run only (see Notes)
  encounter:     Option<Encounter>,  -- the active encounter; None while routing on the map
}

Map {
  layout:   u5,                  -- 1 of 32 layouts (the 5 variable middle layers); derivable from f(seed, mapsCompleted), stored as a cache
  position: u4,                  -- current node, 0..11 (≤12 nodes); genuine mutable state — where the player stands
}

Encounter = Relational | Narrative -- tagged union

Relational {
  fortunate:  u14,               -- one bit per planet on each chart for this encounter
  placements: u32,               -- the other chart, copied from the minted Prince picked by a VRF request on arrival (same packing as Chart)
  state:      u64,               -- the other chart's per-planet state (same shape as Run.state)
  turn:       u3,                -- turn counter, 0..6 (turns per encounter = map number = mapsCompleted + 1, MECHANICS §11)
  precommit:  u4,                -- the opponent's locked-in verb this turn: planet (u3) + action (u1); shown before the player chooses
}

Narrative {
  house:    u4,                  -- 1 of 12 houses
}
```

"Opponent" and "adversary" are internal names for the other chart; player surfaces say *other* ([screens.md §1.2](../presentation/screens.md#12-player-facing-register-no-martial-language)).

## Randomness

Relational and narrative resolution are deterministic.

The prototype uses local seeds and records the house or the Other’s seed and ruler on the visited node.
For a relational encounter, `encounter.fortunate` lists the player’s fortunate planets and the Other’s chart marks each fortunate placement.
Reloading restores both sets of results without rerolling.
For a house, the [response draw](encounters.md#5-planets-in-the-house) uses the run seed, map seed and node ID.
The recorded house, chart and run state on arrival determine the eligible responses, weights and Joy.
Reloading before commitment reproduces the choices.
Any information derivable from public state remains available to the player.

The onchain design calls for a single source of randomness (VRF) with requests at the following points.

- **Once per run** — `Run.seed`, set by a VRF request at run start; the first map derives from it, and the player's tension starts at zero.
  A Prince's first run opens on the fixed first map instead ([map.md §4](map.md#4-seeding)).
- **Once per map rollover** — the next map's seed determines its layout and encounter types.
  The player's Health carries over unchanged.
- **On arrival at a house** — draw the house.
  Its sign and [scene](encounters.md#7-scene-identity-and-selection) follow from the Prince’s chart.
  The contract needs to verify which responses were drawn for that visit.
- **On arrival at a relational encounter** — draw the ruler, the Other and independent [Fortune rolls](mechanics.md#113-fortune) for both charts.
  Apply the Other’s bonuses before drawing its opening move from the same arrival request.
  The encounter keeps the temporary bonuses separate from the run’s stat gains.
- **At turn resolution** — the opponent's *next* precommit (planet + verb), revealed behind the resolution animation.
  The ruler draws the move twice and keeps one (MECHANICS §11.4).
  The draw uses the Other’s placements, current Health and Fortune bonuses along with the player’s action that turn.
  A relational encounter's last turn has no next precommit, so it needs no VRF request.

Everything else is **pseudorandom**: a deterministic function of committed state that the client computes to render and the contract re-derives to bind, storing nothing.
Relational resolution itself is fully deterministic — no crits, no hidden rolls — so the client renders a committed turn instantly and the transaction confirms the identical result.
The client shows the whole graph, every node's type and the results of past arrivals.

## Stored, derived, evented

Three tiers, separated by who needs to read the data.

**Stored** — contract-readable, needed by gameplay logic and the onchain SVG render:
`Prince`, `Position`, `Chart`, and the current `Run` (including its `seed` and `light`).

**Derived** — computed at read time, never written:

- The star-field derives from completed runs: Prince identity and original run index seed position, while final `light` determines radius and opacity ([nft.md](../presentation/nft.md), "The Star-Field").
  All earlier runs are finished.
  The latest run contributes only once **Continue** clears its final encounter or completes the seventh Crossing.
  No separate star array or stored coordinates are needed.
- A planet is **dark** when `tension >= resolve`, using its effective Resolve (Stamina).
  [Restoring Health](mechanics.md#10-health-and-recovery) reduces tension, down to a minimum of zero.
  In a house, a change in Stamina moves tension by the same amount before any Health payment or restoration.
- A run is **over** when `mapsCompleted == 7` or every fielded planet is at zero Health after any planet reveal.
  An encounter awaiting **Continue** remains resumable even if all current planets are dark.
- Map layout and node types derive from the current map seed.

**Evented** — client/indexer-readable only, never contract-readable:
past maps and run history, so the client can render a run's provenance.
Events cannot be read onchain, which is exactly why each run's `light` must stay in storage rather than being evented away with its maps.

## Notes

`numRelationalEncounters` is materialized on the Prince rather than derived, because per-run relational encounter counts are not recoverable from stored state once a run's maps are evented.
A saturating `u8` is enough because the last planet is revealed at 32 encounters.
The prototype uses the same `numRelationalEncounters` counter and excludes narrative encounters.

The Prince's `achievements` bitmap only gains bits.
The active run keeps the progress needed to award them after a reload, since past maps cannot be read from events during play.
It tracks houses visited, houses where the player chose Joy, rulers that yielded Light, stats grown per planet, Others fully combusted, house spending, action choices and the sequence of lit planets for The Last Ember.
At each crossing the run records whether the map just completed was house-free.
The sets of planets that acted and that generated Light on the current map reset at the crossing.
The prototype also keeps a pending bitmap for the next inscription on the Prince artwork.
Dismissing the inscription leaves earned marks intact.

Only the latest run can be active.
The onchain star-field needs each completed run’s `light` and index.
The prototype’s [Journey reading](../presentation/screens.md#73-whats-shown) also uses `mapsCompleted`, the final node’s ruler for a relational encounter and the optional `completedAt` timestamp in Unix seconds.
Older runs without a timestamp still have stars and omit the date.

The packing of `Gains` remains open.
Stamina can grow by twelve steps, Damage can fall below its starting value and [Joy](encounters.md#4-joy) can grant Fortune repeatedly.

For a house, the contract validates the response, the ordered planet selection and any Light payment before applying the [effects](encounters.md#3-how-an-option-resolves) together.
The prototype records the house and sign in `scenarioId` alongside the encounter ID and house number.
The player’s selection is transient until commitment.
The encounter then records `resolved` and whether the player chose `joy`, so reloading cannot apply the effects twice.

The TypeScript prototype uses `Prince` and `Run`; its presentation and history fields are wider than the planned contract storage.
The prototype persists one Prince in `localStorage` (`client/src/state/prince.ts`); a schema change clears the save rather than migrating it.
