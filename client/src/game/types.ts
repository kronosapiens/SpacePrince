export type ElementType = "Fire" | "Earth" | "Air" | "Water";
export type ModalityType = "Cardinal" | "Fixed" | "Mutable";

export type SignName =
  | "Aries" | "Taurus" | "Gemini" | "Cancer" | "Leo" | "Virgo"
  | "Libra" | "Scorpio" | "Sagittarius" | "Capricorn" | "Aquarius" | "Pisces";

export type PlanetName =
  | "Sun" | "Moon" | "Mercury" | "Venus" | "Mars" | "Jupiter" | "Saturn";

export type Dignity = "Domicile" | "Exaltation" | "Neutral" | "Detriment" | "Fall";

export type AspectType =
  | "Conjunction" | "Sextile" | "Square" | "Trine" | "Opposition" | "None";

export type Polarity = "Testimony" | "Affliction";

export interface PlanetBaseStats {
  affliction: number;
  testimony: number;
  resolve: number;
  luck: number;
}

export type PlanetStats = PlanetBaseStats;

export interface PlanetPlacement {
  planet: PlanetName;
  sign: SignName;
  element: ElementType;
  modality: ModalityType;
  dignity: Dignity;
  base: PlanetBaseStats;
  buffs: PlanetBaseStats;
  /** The run's stat gains, set only by `runChart` (chart.ts); natal charts omit it. */
  gains?: PlanetStats;
}

/** Per-planet mutable state. Combustion carries no flag — it is derived,
 *  `tension >= Resolve` (combust.ts `isCombusted`; STATE.md). */
export interface PlanetState {
  tension: number;
}

export interface Chart {
  id: string;
  name: string;
  isDiurnal: boolean;
  ascendantSign: SignName;
  ascendantLongitude?: number;
  planets: Record<PlanetName, PlanetPlacement>;
}

export interface AspectConnection {
  from: PlanetName;
  to: PlanetName;
  aspect: Exclude<AspectType, "None">;
  /** Circle-fraction multiplier as an exact rational (MECHANICS §9); `num < 0`
   *  inverts valence. `den` divides every effective stat, so propagation
   *  magnitudes are integers — no float multipliers anywhere. */
  num: number;
  den: number;
}

export interface PropagationEntry {
  side: "self" | "other";
  source: PlanetName;
  target: PlanetName;
  delta: number;
  /** The polarity that landed on the target. Carries the heal/harm signal
   *  even when `delta` clamps to 0 (e.g. testimony to a planet already at
   *  0 tension); inferring from `delta` sign alone is unsafe. */
  polarity: Polarity;
  note: string;
}

export interface TurnLogEntry {
  id: string;
  turnIndex: number;
  playerPlanet: PlanetName;
  opponentPlanet: PlanetName;
  /** Valence the player chose this turn (lands on the opponent). */
  playerValence: Polarity;
  /** Valence the opponent precommitted this turn (lands on the player). */
  opponentValence: Polarity;
  playerDelta: number;
  opponentDelta: number;
  playerCombust?: boolean;
  opponentCombust?: boolean;
  propagation: PropagationEntry[];
  lightGain: number;
}

export type SideState = Record<PlanetName, PlanetState>;

// ── Encounters ────────────────────────────────────────────────────────────────

export interface RelationalEncounter {
  kind: "relational";
  id: string;
  opponentChart: Chart;
  opponentState: SideState;
  /** Other's opening rolls; absent on encounters saved before necessity animation. */
  necessity?: NecessityEntry[];
  /** Self's relational-entry rolls; absent on older saves and manually spawned encounters. */
  selfNecessity?: NecessityEntry[];
  /** Fielded planets — the roster both sides draw from, mirroring the player's
   *  unlock tier (MECHANICS §11.1). The opponent's chart still holds all seven
   *  placements; only these are sent and rendered solid. */
  roster: PlanetName[];
  /** Opponent's planet per turn; the length is the encounter's turn count
   *  (`relationalTurnCount`). Entries past the current turn are redrawn as
   *  each turn resolves. */
  sequence: PlanetName[];
  /** Opponent's precommitted action per turn, parallel to `sequence`. Drawn
   *  with the planet by the ruler's rule (`drawOpponentMove`) and locked at
   *  turn start, so the player always chooses with full information. */
  opponentActions: Polarity[];
  turnIndex: number;
  log: TurnLogEntry[];
  resolved: boolean;
}

export interface NarrativeEncounter {
  kind: "narrative";
  id: string;
  house: number; // 1..12
  scenarioId: string;
  joy?: boolean;
  resolved: boolean;
}

export type EncounterState = RelationalEncounter | NarrativeEncounter;

// ── Map ───────────────────────────────────────────────────────────────────────

export type Pillar = "L" | "C" | "R";
export type LayerCount = 1 | 2;
export type LayerPattern = LayerCount[];
export type EdgeType =
  | "pillar" | "horizontal" | "bookend-upper" | "bookend-lower" | "cross";

export interface MapNode {
  id: string;
  layer: number;
  pillar: Pillar;
}

export interface MapEdge {
  from: string;
  to: string;
  type: EdgeType;
}

export interface MapGraph {
  pattern: LayerPattern;
  nodes: MapNode[];
  edges: MapEdge[];
}

export type NodeContent =
  /** `ruler` is the ruler the encounter started under, absent until the node is entered. */
  | { kind: "relational"; opponentSeed: number; ruler?: PlanetName }
  | { kind: "narrative"; house: number };

export interface NodeOutcome {
  nodeId: string;
  kind: "relational" | "narrative";
  // Free-form summary of the encounter's outcome.
  summary: string;
  lightDelta: number;
  combusts: PlanetName[];
}

export interface NecessityEntry {
  planet: PlanetName;
  /** Tension added; zero when every roll succeeds, still recorded for a lit planet. */
  amount: number;
}

/** The player's uncombust rolls, seeded at map creation and shown on entry. */
export interface MapBoundary {
  /** One entry per planet combusted at the crossing; failed rolls included. */
  uncombusts: Array<{ planet: PlanetName; chance: number; success: boolean }>;
  /** Legacy map Necessity records; empty on newly created maps. */
  necessity: NecessityEntry[];
}

export interface MapState {
  id: string;
  seed: number;
  graph: MapGraph;
  currentNodeId: string;
  visitedNodeIds: string[];
  rolledNodes: Record<string, NodeContent>;
  outcomes: Record<string, NodeOutcome>;
  /** Absent on legacy maps created before boundary records. */
  boundary?: MapBoundary;
}

// ── Run / Prince (STATE.md) ──────────────────────────────────────────────────

/** Append-only, in-memory log of finished maps (each carries its own per-node
 *  `outcomes`). Not persisted — a real client would read these from chain
 *  events. See `STATE.md`. */
export type RunEvent = { kind: "map-completed"; map: MapState };

export interface AchievementProgress {
  /** On older saves only, the first map whose turn history is known in full. */
  firstTrackedMap?: number;
  previousMapHouseFree?: boolean;
  houses: number[];
  joys: number[];
  rulers: PlanetName[];
  grown: Partial<Record<PlanetName, (keyof PlanetStats)[]>>;
  conquered: number;
  spentLight: boolean;
  choseDamage: boolean;
  lastEmber: "waiting" | "seven" | "one";
  /** Reset at each map crossing. */
  voices: PlanetName[];
  actors: PlanetName[];
}

export interface Run {
  achievementProgress?: AchievementProgress;
  /** Newly earned marks awaiting inscription on the next return or run-end card. */
  pendingAchievements?: number;
  id: string;
  seed: number;
  /** Per-planet tension; persists across encounters and maps, resets only
   *  at run start. Combustion is derived from it, never stored. */
  state: SideState;
  /** Cumulative Light — this run's score, its permanent record. */
  light: number;
  /** Per-planet stat changes from narrative choices; they last the rest of the
   *  run and reset at run start. Read through `runChart` (chart.ts). A negative
   *  value is a stat given up, which never takes the stat below 12. */
  gains: Record<PlanetName, PlanetStats>;
  /** The current map only; finished maps are pushed to `events`. */
  map: MapState;
  /** Maps finished this run (0..MAPS_PER_RUN); the run ends by completion at the cap. */
  mapsCompleted: number;
  encounter: EncounterState | null;
  /** No-repeat bookkeeping — active-run-only (STATE.md). */
  seenScenarioIds: string[];
  /** In-memory history of finished maps; not persisted. */
  events: RunEvent[];
}

export interface BirthData {
  iso: string;
  lat: number;
  lon: number;
}

export interface Prince {
  id: string;
  position: BirthData;
  chart: Chart;
  /** Cumulative lifetime relational encounters; gates the unlock ramp (MECHANICS §11.1). */
  numRelationalEncounters: number;
  /** Earned achievement bitmap, retained across runs. */
  achievements: number;
  /** Every run this Prince has played. The active run is the tail iff it is not
   *  over (STATE.md). Historical runs (incl. their Light) are read off this. */
  runs: Run[];
}
