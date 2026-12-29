# Space Prince — Map Construction Spec

This document defines the construction rules for the roguelike map traversed each run.

It covers topology only.
Visual treatment lives in [style.md §10](../presentation/style.md#10-the-maps-visual-treatment) and the Map screen in [screens.md §4](../presentation/screens.md#4-map-screen), which also covers what is rolled onto each node.
Traversal and encounter resolution are in [mechanics.md §11](mechanics.md#11-encounter--map--run-flow).

The implementation is `client/src/game/map-gen.ts` (topology) and `map-content.ts` (per-node content).
[`tree.html`](tree.html), beside this file, is the original interactive prototype — live layer sliders, pattern overrides, and reseed — kept for exploring the grammar.

---

## 1. Scope and Goals

### Goals

- Each run produces a unique traversable map.
- The canonical Kabbalistic Sephirot arises rarely but discoverably ("deniably so").
- No authored meaning is attached to any single shape — every generated tree is a valid tree.
- Construction rules are simple enough to implement on-chain if needed.

### In Scope (v1)

- Layer pattern generation.
- Edge rules.
- Graph output: nodes with `(layer, pillar)` positions + edge list.

### Out of Scope (v1)

- Planet-to-sephirot semantic mapping.
- Traversal mechanics and rewards (mechanics.md).
- Visual rendering (style.md, screens.md).

---

## 2. Topology Grammar

Seven layers arranged top to bottom.
Each layer contains either one central node (`C`) or a pair of side nodes (`L` + `R`).

- **L1** (top): always `C`.
- **L2 – L6**: independently `C` or `L+R`, each with probability `p = 0.5` of being double.
- **L7** (bottom): always `C`.

This yields `2^5 = 32` equally likely layer patterns.

### Node count

- Min: 7 (all singles)
- Max: 12 (all doubles)
- Mean: 9.5

### Canonical reference

The canonical Kabbalistic pattern `[1, 2, 2, 1, 2, 1, 1]` (Keter / Chokmah-Binah / Chesed-Geburah / Tiferet / Netzach-Hod / Yesod / Malchut) is one of the 32 patterns and occurs with frequency `1/32 ≈ 3.1%`.

No special treatment is given to the canonical pattern at generation time; it is just one valid tree among equals.
The client numbers layers from the bottom, where the player starts, and stores this pattern as `[1, 1, 2, 1, 2, 2, 1]` (`TREE_OF_LIFE_PATTERN`), so the Tree stands upright on the map.
With the edge rules below it has the twenty-two channels of [Cordovero's arrangement](../research/astrology/kabbalah-hermetic-notes.md#the-tree-and-its-twenty-two-channels).

---

## 3. Edge Rules

Four rules produce the full edge set.
Pillars are referenced as `L` (left), `C` (center), `R` (right).

### 3.1 Pillar spines

Each pillar has a vertical spine connecting sequential occurrences of nodes in that pillar.

- **Center pillar:** every central node connects to the next central node below it (skipping intervening double layers).
- **Left pillar:** every `L` node connects to the next `L` node below it.
- **Right pillar:** every `R` node connects to the next `R` node below it.

### 3.2 Horizontal pair

In every double layer, the `L` and `R` nodes are connected.

### 3.3 Asymmetric bookend

At each boundary between a central node and an adjacent stretch of double layers:

- **Upper central → down:** connects only to the `L` and `R` of the *immediately adjacent* double layer below it.
- **Lower central → up:** connects to the `L` and `R` of *every* double layer in the stretch above it.

This asymmetry is common to the traditional arrangements of the Tree, where Tiferet has channels to Chokmah and Binah and Keter has none to Chesed and Geburah.
It keeps the lower central node graph-dominant (echoing Malchut as the receiver of all upward flow) without duplicating the symmetry everywhere.

### 3.4 Adjacent-double cross

Whenever two double layers are directly adjacent (no central layer between them), connect them with an X:

- `L` of the upper layer → `R` of the lower layer
- `R` of the upper layer → `L` of the lower layer

In a stretch of `k` consecutive double layers, this produces `2 · (k - 1)` cross edges.
Combined with the pillar spines (§3.1) and horizontal pairs (§3.2), every pair of consecutive doubles becomes fully cross-connected.

This rule is drawn from Cordovero's arrangement, which has channels from Binah to Chesed and from Chokmah to Geburah where Kircher's has none, and restores the traditional 22-path count when applied to `[1, 2, 2, 1, 2, 1, 1]`.

### 3.5 Canonical edge count

The canonical `[1, 2, 2, 1, 2, 1, 1]` pattern produces exactly 22 edges, matching the traditional 22-path Tree of Life:

- 7 pillar spine
- 3 horizontal pair
- 4 upper-bookend
- 6 lower-bookend
- 2 adjacent-double cross (between L2 and L3)

---

## 4. Seeding

The map seed determines the graph and the kind of encounter at each ordinary node.
Each node draws its kind from `(map seed, node id)`, so the route cannot change the kinds ahead.
Entry and The Crossing have fixed roles.

The player commits to a node before the arrival draw selects a house or a relational encounter's ruler and Other.
Each house is equally likely.
The Prince’s chart determines the house’s sign, [ruler and occupants](houses.md#2-what-the-chart-supplies).
The [response draw](encounters.md#1-choosing-an-exchange) uses the occupants and the run state on arrival.
In a relational encounter, each [revealed planet](mechanics.md#111-planet-reveal-schedule) is equally likely to rule.
The map records the result on arrival.

Every Prince's first run opens on the same layout (`FIRST_MAP_SEED` in `client/src/game/run.ts`).
Its pattern is `[1, 1, 1, 2, 1, 1, 1]`.
After two relational encounters, the player can skip the houses, visit either one or visit both in either order.
All five routes lead through two more relational encounters to The Crossing.
The Moon rules the first meeting because it is the only revealed planet.
Later meetings draw from the growing roster.

Whether the chart should additionally *bias* generation (e.g. per-layer probabilities) on top of the seed remains open — see §6.

The prototype uses [local seeds](state.md#randomness) to reproduce the responses after a reload.

---

## 5. Graph Properties

For any generated pattern, the following hold by construction:

- **Connected.** Every node is reachable from every other node via the edge rules.
- **Central nodes are articulation points.** Removing any central node disconnects the graph (apart from the trivial case of L1/L7 at the ends).
- **Deterministic from pattern.** Given the same 7-layer pattern, edges are identical.
  No additional RNG is used after pattern selection.

---

## 6. Open Questions

- Whether layer probability stays at flat `0.5` or becomes chart-derived.
- Whether to guarantee a minimum traversal length or branch count.
- Whether encounter assignment should ever depend on the `(pillar, layer)` coordinate; today it is uniform ([screens.md §4.3](../presentation/screens.md#43-node-generation)).

---

## 7. Relationship to Other Specs

- [style.md §10](../presentation/style.md#10-the-maps-visual-treatment) and [screens.md §4](../presentation/screens.md#4-map-screen) — how the map is drawn and what each node shows.
- [mechanics.md](mechanics.md) — encounter resolution once the player reaches a node.
- [chart.md](chart.md) — natal chart construction; may feed map seeding.
