import { describe, expect, it } from "vitest";
import { computeProjectedEffects, type ComputeProjectedEffectsInput } from "@/game/projections";
import { getAspects } from "@/game/aspects";
import { PLANETS } from "@/game/data";
import { seededChart, blankSideState } from "@/game/chart";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { beginRun } from "@/game/run";
import { beginRelationalEncounter } from "@/game/encounter";
import { resolveTurn } from "@/game/turn";
import { createStubPrince } from "./fixtures";
import type { RelationalEncounter, PlanetName, Run } from "@/game/types";

describe("propagation projections", () => {
  it("returns no effects when source planet is combusted", () => {
    const chart = seededChart(42);
    const opp = seededChart(99);
    const playerState = blankSideState();
    // At Resolve = combusted (derived, STATE.md).
    playerState.Sun.tension = getEffectiveStatsFromPlacement(chart.planets.Sun).resolve;
    const projected = computeProjectedEffects({
      playerChart: chart,
      opponentChart: opp,
      playerPlanet: "Sun",
      opponentPlanet: "Moon",
      playerValence: "Affliction",
      opponentValence: "Affliction",
      playerState,
      opponentState: blankSideState(),
      playerAspects: getAspects(chart),
      opponentAspects: getAspects(opp),
      roster: PLANETS,
    });
    expect(projected.self).toEqual({});
    expect(projected.other).toEqual({});
  });

  it("skips combusted propagation targets and drops zero-delta afflictions", () => {
    const chart = seededChart(7);
    const opp = seededChart(11);
    // Every player planet except the struck one is combusted, so propagation
    // has nowhere to land: only Mars itself may project.
    const playerState = blankSideState();
    for (const p of Object.keys(playerState) as Array<keyof typeof playerState>) {
      if (p !== "Mars") playerState[p].tension = getEffectiveStatsFromPlacement(chart.planets[p]).resolve;
    }
    const projected = computeProjectedEffects({
      playerChart: chart,
      opponentChart: opp,
      playerPlanet: "Mars",
      opponentPlanet: "Saturn",
      playerValence: "Affliction",
      opponentValence: "Affliction",
      playerState,
      opponentState: blankSideState(),
      playerAspects: getAspects(chart),
      opponentAspects: getAspects(opp),
      roster: PLANETS,
    });
    expect(Object.keys(projected.self)).toEqual(["Mars"]);
    for (const d of [...Object.values(projected.self), ...Object.values(projected.other)]) {
      expect(d!.delta !== 0 || d!.polarity === "Testimony").toBe(true);
    }
  });

  it("models phase order: the Other's Damage that combusts your actor preempts your action", () => {
    const chart = seededChart(42);
    const opp = seededChart(99);
    const base: ComputeProjectedEffectsInput = {
      playerChart: chart,
      opponentChart: opp,
      playerPlanet: "Sun",
      opponentPlanet: "Moon",
      playerValence: "Affliction",
      opponentValence: "Affliction",
      playerState: blankSideState(),
      opponentState: blankSideState(),
      playerAspects: getAspects(chart),
      opponentAspects: getAspects(opp),
      roster: PLANETS,
    };
    // Untouched, your actor survives the Other's Damage and its action lands.
    expect(Object.keys(computeProjectedEffects(base).other).length).toBeGreaterThan(0);
    // One point of remaining Resolve: the Other's Damage combusts your actor
    // first, so your action never lands.
    const playerState = blankSideState();
    playerState.Sun.tension = getEffectiveStatsFromPlacement(chart.planets.Sun).resolve - 1;
    expect(computeProjectedEffects({ ...base, playerState }).other).toEqual({});
  });

  it("a catcher combusted by the blow spares its neighbours the ripple", () => {
    const chart = seededChart(7);
    const opp = seededChart(11);
    // Sun has a web and enough Resolve to survive the clean hit in these charts.
    const catcher = "Sun";
    const base: ComputeProjectedEffectsInput = {
      playerChart: chart,
      opponentChart: opp,
      playerPlanet: catcher,
      opponentPlanet: "Saturn",
      playerValence: "Affliction",
      opponentValence: "Affliction",
      playerState: blankSideState(),
      opponentState: blankSideState(),
      playerAspects: getAspects(chart),
      opponentAspects: getAspects(opp),
      roster: PLANETS,
    };
    // Untouched, the blow ripples past the catcher into its web.
    const rippling = computeProjectedEffects(base);
    expect(Object.keys(rippling.self).length).toBeGreaterThan(1);
    // At one point of remaining Resolve the catcher combusts on landing and conducts nothing.
    const playerState = blankSideState();
    playerState[catcher].tension = getEffectiveStatsFromPlacement(chart.planets[catcher]).resolve - 1;
    const combusting = computeProjectedEffects({ ...base, playerState });
    expect(Object.keys(combusting.self)).toEqual([catcher]);
  });
});

// Only fielded planets conduct (MECHANICS §11.1): a ghost is drawn without its
// aspect web, so a hop into one would be a beat the player hears but cannot see.
describe("propagation — only the fielded roster conducts", () => {
  it("the projection reaches no planet outside the roster", () => {
    const chart = seededChart(7);
    const opp = seededChart(11);
    // Both Moons have room to heal and send an effect through their web.
    const projected = computeProjectedEffects({
      playerChart: chart,
      opponentChart: opp,
      playerPlanet: "Moon",
      opponentPlanet: "Moon",
      playerValence: "Testimony",
      opponentValence: "Testimony",
      playerState: { ...blankSideState(), Moon: { tension: 12 } },
      opponentState: { ...blankSideState(), Moon: { tension: 12 } },
      playerAspects: getAspects(chart),
      opponentAspects: getAspects(opp),
      roster: ["Moon"],
    });
    expect(Object.keys(projected.self)).toEqual(["Moon"]);
    expect(Object.keys(projected.other)).toEqual(["Moon"]);
  });

  it("the resolver logs no hop into a ghost and leaves its tension alone", () => {
    const prince = createStubPrince({ seed: 7 });
    const run = beginRun(42);
    const full = beginRelationalEncounter({ run, opponentSeed: 99, lifetimeRelationalEncounterCount: 64 });
    // Sun has a web on both charts, so the full roster has somewhere to
    // ripple; the same fight, that planet against itself, at the two rosters.
    const planet = "Sun";
    const withRoster = (roster: PlanetName[]): Run => {
      const sequence = [...full.sequence];
      sequence[full.turnIndex] = planet;
      const enc: RelationalEncounter = { ...full, roster, sequence };
      return { ...run, encounter: enc };
    };
    const rippling = resolveTurn(withRoster([...full.roster]), prince.chart, planet, "Affliction", () => 0)!;
    expect(rippling.log.propagation.length).toBeGreaterThan(0);

    const solo = withRoster([planet]);
    const contained = resolveTurn(solo, prince.chart, planet, "Affliction", () => 0)!;
    expect(contained.log.propagation).toEqual([]);
    const soloEnc = solo.encounter as RelationalEncounter;
    for (const p of PLANETS) {
      if (p === planet) continue;
      expect(contained.run.state[p].tension).toBe(run.state[p].tension);
      expect(contained.encounter.opponentState[p].tension).toBe(soloEnc.opponentState[p].tension);
    }
  });
});
