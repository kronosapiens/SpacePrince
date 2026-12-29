import { describe, expect, it } from "vitest";
import { beginRun } from "@/game/run";
import { runChart } from "@/game/chart";
import { beginRelationalEncounter, encounterRuler } from "@/game/encounter";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { computeProjectedEffects } from "@/game/projections";
import { PLANETS } from "@/game/data";
import { logToBeats, scoreBeats, turnLight, type ScoreTurn } from "@/game/score";
import { resolveTurn } from "@/game/turn";
import { createStubPrince } from "./fixtures";
import type { RelationalEncounter, PlanetName, Polarity, Run } from "@/game/types";

function setup(opponentSeed: number) {
  const prince = createStubPrince({ seed: 7 });
  const base = beginRun(42);
  const enc = beginRelationalEncounter({
    run: base,
    opponentSeed,
    lifetimeRelationalEncounterCount: prince.numRelationalEncounters,
  });
  const run: Run = { ...base, encounter: enc };
  return { prince, run, enc };
}

/** Resolve the turn and project it from the same pre-turn inputs, then compare
 *  the two beat lists under every ruler. Rolls are irrelevant — resolution is
 *  deterministic (§7) and the rng only feeds the next turn's draw. */
function compare(
  opponentSeed: number,
  playerValence: Polarity,
  prepare?: (ctx: { run: Run; enc: RelationalEncounter; playerPlanet: PlanetName }) => void,
) {
  const { prince, run, enc } = setup(opponentSeed);
  // This Saturn has a web and enough Health to answer a 48 Damage hit.
  const playerPlanet = "Saturn";
  prepare?.({ run, enc, playerPlanet });
  const opponentPlanet = enc.sequence[enc.turnIndex]!;
  const opponentAction = enc.opponentActions[enc.turnIndex]!;
  // `resolveTurn` clones the player's state, so `run.state` stays the pre-turn read.
  const before = {
    self: runChart(prince.chart, run), other: enc.opponentChart, selfState: run.state, roster: enc.roster,
  };
  const turn: ScoreTurn = { ...before, playerPlanet, opponentAction };

  const projection = computeProjectedEffects({
    playerChart: before.self,
    opponentChart: enc.opponentChart,
    playerPlanet,
    opponentPlanet,
    playerValence,
    opponentValence: opponentAction,
    playerState: run.state,
    opponentState: enc.opponentState,
    roster: enc.roster,
  });
  const result = resolveTurn(run, prince.chart, playerPlanet, playerValence, () => 0)!;

  for (const ruler of PLANETS) {
    expect(
      scoreBeats(ruler, projection.beats, turn),
      `${ruler} @ seed ${opponentSeed}/${playerValence}`,
    ).toBe(scoreBeats(ruler, logToBeats(result.log), turn));
  }

  // Stronger than the score alone: the two lists are the same beats, in the
  // same order, so no rule can key on something only one side produces.
  expect(projection.beats).toEqual(logToBeats(result.log));

  // Compare the projected award to the actual change across the Other's chart.
  const changes = enc.roster.map((p) => result.encounter.opponentState[p].tension - enc.opponentState[p].tension);
  expect(scoreBeats("Mars", projection.beats, turn)).toBe(changes.reduce((sum, d) => sum + Math.max(0, d), 0));
  expect(scoreBeats("Venus", projection.beats, turn)).toBe(changes.reduce((sum, d) => sum + Math.max(0, -d), 0));

  const ruler = encounterRuler(enc);
  expect(result.log.lightGain).toBe(turnLight(result.log, ruler, before));
  expect(result.run.light - run.light).toBe(result.log.lightGain);
  return { projection, result, turn, playerPlanet, opponentPlanet, ruler };
}

const SEEDS = [11, 42, 99, 123];
const VALENCES: Polarity[] = ["Testimony", "Affliction"];

describe("preview and outcome score the same beats", () => {
  for (const seed of SEEDS) {
    for (const valence of VALENCES) {
      it(`seed ${seed}, ${valence}`, () => {
        compare(seed, valence);
      });
    }
  }

  it("includes Fortune in the reply, propagation and the ruler's Light", () => {
    const { projection, result } = compare(99, "Testimony", ({ enc, playerPlanet }) => {
      enc.fortunate = [playerPlanet];
      enc.roster = ["Sun", "Saturn"];
      enc.opponentChart.ascendantSign = "Taurus"; // Venus rewards healing.
      enc.sequence[0] = "Sun";
      enc.opponentActions[0] = "Testimony";
      enc.opponentChart.planets.Sun.sign = enc.opponentChart.planets.Saturn.sign;
      enc.opponentState.Sun.tension = enc.opponentState.Saturn.tension = 36;
    });
    const healing = getEffectiveStatsFromPlacement(createStubPrince().chart.planets.Saturn).testimony + 12;
    expect(projection.other.Sun?.delta).toBe(-healing);
    expect(projection.other.Saturn?.delta).toBe(-healing);
    expect(result.log.lightGain).toBe(healing * 2);
  });

  it("Venus counts all Healing through an opposition even when the direct hit finishes its target", () => {
    const { projection, result } = compare(99, "Affliction", ({ enc }) => {
      enc.roster = ["Sun", "Saturn"];
      enc.opponentChart.ascendantSign = "Taurus";
      enc.sequence[0] = "Sun";
      enc.opponentActions[0] = "Testimony";
      const { Sun, Saturn } = enc.opponentChart.planets;
      Sun.sign = "Aries";
      Saturn.sign = "Libra";
      enc.opponentState.Sun.tension = getEffectiveStatsFromPlacement(Sun).resolve - 3;
      enc.opponentState.Saturn.tension = 5;
    });
    expect(projection.other.Sun?.delta).toBe(3);
    expect(projection.other.Saturn?.delta).toBe(-5);
    expect(result.log.lightGain).toBe(5);
  });

  it("a finishing hit conducts full Damage and scores what each planet takes", () => {
    const { projection, result, turn } = compare(99, "Affliction", ({ enc }) => {
      enc.roster = ["Sun", "Saturn"];
      enc.sequence[enc.turnIndex] = "Sun";
      enc.opponentActions[enc.turnIndex] = "Testimony";
      const { Sun, Saturn } = enc.opponentChart.planets;
      Sun.sign = Saturn.sign;
      enc.opponentState.Sun.tension = getEffectiveStatsFromPlacement(Sun).resolve - 1;
      enc.opponentState.Saturn.tension = getEffectiveStatsFromPlacement(Saturn).resolve - 24;
    });
    expect(result.log.opponentCombust).toBe(true);
    expect(result.log.opponentDelta).toBe(1);
    expect(projection.other.Sun?.delta).toBe(1);
    expect(projection.other.Saturn?.delta).toBe(24);
    expect(scoreBeats("Mars", projection.beats, turn)).toBe(25);
    expect(projection.beats.slice(-2)).toEqual([
      { kind: "combust", side: "other", target: "Saturn" },
      { kind: "combust", side: "other", target: "Sun" },
    ]);
    expect(scoreBeats("Saturn", projection.beats, turn)).toBe(
      getEffectiveStatsFromPlacement(turn.other.planets.Sun).resolve +
      getEffectiveStatsFromPlacement(turn.other.planets.Saturn).resolve,
    );
  });

  it("your own planet going dark generates nothing under Saturn", () => {
    const { projection, result, turn, playerPlanet } = compare(11, "Testimony", ({ run, enc, playerPlanet }) => {
      // Your planet catches the Other's Damage one point under its Resolve and
      // goes out before it acts, so nothing lands on their side either.
      run.state[playerPlanet].tension =
        getEffectiveStatsFromPlacement(createStubPrince({ seed: 7 }).chart.planets[playerPlanet]).resolve - 1;
      enc.opponentActions[enc.turnIndex] = "Affliction";
    });
    expect(result.log.playerCombust).toBe(true);
    expect(projection.beats).toContainEqual({ kind: "combust", side: "self", target: playerPlanet });
    // Only the Other's planets going dark count, and none did.
    expect(scoreBeats("Saturn", projection.beats, turn)).toBe(0);
  });

  it("the Sun reads the remaining Resolve before the turn, in outcome as in preview", () => {
    // Your acting planet starts ahead of every other lit planet, with
    // enough left to survive the Other's Affliction, which drops it behind them
    // before it acts. It had the most before the turn, so its hits on the Other
    // still count.
    const { projection, result, turn, ruler } = compare(42, "Affliction", ({ run, enc, playerPlanet }) => {
      enc.opponentChart.ascendantSign = "Leo";
      enc.opponentActions[enc.turnIndex] = "Affliction";
      const chart = createStubPrince({ seed: 7 }).chart;
      for (const p of enc.roster) {
        const max = getEffectiveStatsFromPlacement(chart.planets[p]).resolve;
        run.state[p].tension = Math.max(0, max - (p === playerPlanet ? 60 : 59));
      }
    });
    expect(ruler).toBe("Sun");
    expect(result.log.playerDelta).toBeGreaterThan(1);
    expect(result.log.lightGain).toBeGreaterThan(0);
    expect(result.log.lightGain).toBe(
      scoreBeats("Venus", projection.beats, turn) + scoreBeats("Mars", projection.beats, turn),
    );
  });
});

describe("the ruler rotates across encounters", () => {
  it("different opponent seeds give different scoring rules", () => {
    const seen = new Set<PlanetName>();
    for (const seed of [11, 42, 99, 123, 7, 5, 3, 2]) {
      seen.add(encounterRuler(setup(seed).enc));
    }
    expect(seen.size).toBeGreaterThan(1);
  });
});
