import { blankSideState, chartRuler, seededChart } from "./chart";
import { rollFortune } from "./fortune";
import { drawOpponentMove } from "./opponent-move";
import { opponentSeedForRuler, seedRuler } from "./map-content";
import { getEffectiveStatsFromPlacement } from "./relational";
import { mulberry32 } from "./rng";
import { unlockedPlanets } from "./unlocks";
import type {
  Chart,
  RelationalEncounter,
  NarrativeEncounter,
  PlanetName,
  Polarity,
  Run,
  SideState,
} from "./types";

/** The ruler of the Other's Ascendant sets the map color, theme and scoring rule. */
export function encounterRuler(enc: RelationalEncounter): PlanetName {
  return chartRuler(enc.opponentChart);
}

export interface BeginRelationalInput {
  run: Run;
  opponentSeed: number;
  lifetimeRelationalEncounterCount: number;
  devUnlockAll?: boolean;
  encounterIdSeed?: number;
}

/** Roll the opponent's turns from a roster: one move per turn, each drawn by
 *  its ruler's rule (`drawOpponentMove`) from `opponentState` as it stands.
 *  Resolving a turn redraws the next, so only the current turn's move is ever
 *  played. Shared by encounter start and dev re-mirroring (when the unlock
 *  tier changes, the opponent re-fields to match). */
export function rollOpponentTurns(
  opponentChart: Chart,
  opponentState: SideState,
  roster: PlanetName[],
  rng: () => number,
  turns: number,
): { sequence: PlanetName[]; opponentActions: Polarity[] } {
  const ruler = chartRuler(opponentChart);
  const sequence: PlanetName[] = [];
  const opponentActions: Polarity[] = [];
  for (let i = 0; i < turns; i++) {
    const { planet, action } = drawOpponentMove(opponentChart, opponentState, roster, ruler, rng);
    sequence.push(planet);
    opponentActions.push(action);
  }
  return { sequence, opponentActions };
}

export function beginRelationalEncounter(input: BeginRelationalInput): RelationalEncounter {
  const { run, opponentSeed, lifetimeRelationalEncounterCount, devUnlockAll, encounterIdSeed } = input;
  const roster = unlockedPlanets(lifetimeRelationalEncounterCount, devUnlockAll);
  // The arrival draw names an unlocked ruler. Match the Other's Ascendant to it.
  const acceptedSeed = opponentSeedForRuler(opponentSeed, seedRuler(opponentSeed, roster));
  // Player-facing name: the self/other axis, never adversary (screens.md).
  const opponentChart = seededChart(acceptedSeed, `Other ${acceptedSeed % 9999}`);
  const mapNumber = run.mapsCompleted + 1;
  const opponentState = blankSideState();
  // The Other arrives at half Health after placement and map bonuses.
  for (const placement of Object.values(opponentChart.planets)) {
    placement.gains = {
      resolve: 12 * run.mapsCompleted,
      testimony: 12 * Math.floor(mapNumber / 2),
      affliction: mapNumber === 7 ? 12 : 0,
      luck: 0,
    };
    opponentState[placement.planet].tension = getEffectiveStatsFromPlacement(placement).resolve / 2;
  }
  const arrivalSeed = encounterIdSeed ?? acceptedSeed;
  for (const planet of rollFortune(opponentChart, opponentState, roster, arrivalSeed, "other")) {
    opponentChart.planets[planet].fortunate = "relational";
  }
  // Mirrored matchup (MECHANICS §11.1): the opponent fields exactly the planets
  // the player has unlocked — Moon v Moon, then 2v2, up to 7v7. Turn count is
  // the map number, so a single planet may simply be sent on repeat turns.
  const rng = mulberry32(arrivalSeed);
  const { sequence, opponentActions } = rollOpponentTurns(
    opponentChart, opponentState, roster, rng, mapNumber,
  );
  return {
    kind: "relational",
    // The ID feeds turn RNG; retain its original salt to preserve seeded outcomes.
    id: `enc_combat_${run.id}_${acceptedSeed}`,
    opponentChart,
    opponentState,
    roster,
    sequence,
    opponentActions,
    turnIndex: 0,
    log: [],
    resolved: false,
  };
}

export interface BeginNarrativeInput {
  run: Run;
  house: number;
  scenarioId: string;
}

export function beginNarrativeEncounter(input: BeginNarrativeInput): NarrativeEncounter {
  const { run, house, scenarioId } = input;
  return {
    kind: "narrative",
    id: `enc_narr_${run.id}_${house}_${Date.now()}`,
    house,
    scenarioId,
    resolved: false,
  };
}
