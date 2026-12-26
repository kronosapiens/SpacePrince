import { runChart } from "@/game/chart";
import { newlyCombusted } from "@/game/combust";
import { getEffectiveStats, STAT_KEYS } from "@/game/relational";
import { hashString, mulberry32 } from "@/game/rng";
import { resolveTurn } from "@/game/turn";
import type { Run } from "@/game/types";
import { unlockedPlanets } from "@/game/unlocks";
import { relationalTension, type PlayContext, type Policy } from "./play";
import { best, POLICIES, randomPolicy } from "./policies";
import { routeChoices, type Route } from "./routes";

// Earlier turns can consume different numbers of draws. Match route and house
// choices at each node independently of the relational tie breaks.
function atNode(play: PlayContext, run: Run, choice: "route" | "house"): PlayContext {
  const { chartSeed, gameSeed } = play.trial;
  const seed = hashString(`simple_${choice}_${chartSeed}_${gameSeed}_${run.mapsCompleted + 1}_${run.map.currentNodeId}`);
  return { ...play, rng: mulberry32(seed) };
}

export const TRAININGS = ["preserve", "develop", "adapt"] as const;
export type Training = typeof TRAININGS[number];

function houseStrategy(training: Training): Policy["narrative"] {
  return (play, run, options) => {
    const roster = unlockedPlanets(play.prince.numRelationalEncounters);
    function totals(state: Run) {
      const chart = runChart(play.prince.chart, state);
      let health = 0, constitution = 0, gain = 0;
      for (const p of roster) {
        const max = getEffectiveStats(chart, p).resolve;
        constitution += max;
        health += Math.max(0, max - state.state[p].tension);
        for (const stat of STAT_KEYS) gain += state.gains[p][stat] - run.gains[p][stat];
      }
      return { health, constitution, gain };
    }
    const entry = totals(run);
    const develop = training === "develop" || (training === "adapt" && 2 * entry.health > entry.constitution);
    const choices = options.flatMap(({ option, selections, resolve }) =>
      selections.map((selection) => ({ optionId: option.id, selection, next: resolve(selection) })));
    return best(choices, ({ next }) => {
      const { health, gain } = totals(next);
      const alive = health > 0 ? 1 : 0;
      return develop ? [alive, gain, health, next.light] : [alive, health, gain, next.light];
    }, atNode(play, run, "house").rng);
  };
}

function byOutcome(rank: (turn: { light: number; healthLost: number; planetsLost: number }) => [number, number]): Policy["relational"] {
  return (play, run, actions) => {
    const chart = runChart(play.prince.chart, run);
    return best(actions, ({ planet, verb }) => {
      const result = resolveTurn(run, play.prince.chart, planet, verb, () => 0)!;
      const { created, eased } = relationalTension(result.log);
      return rank({
        light: result.log.lightGain,
        healthLost: created - eased,
        planetsLost: newlyCombusted(chart, run.state, result.run.state).length,
      });
    }, play.rng);
  };
}

export const encounters = {
  aggressive: POLICIES.aggressive.relational,
  greedy: byOutcome(({ light, healthLost }) => [light, -healthLost]),
  cautious: byOutcome(({ light, planetsLost }) => [-planetsLost, light]),
  defensive: byOutcome(({ light, healthLost }) => [-healthLost, light]),
};

export function player(encounter: keyof typeof encounters, training: Training, route: Route, draftHouses = false): Policy {
  return {
    draftHouses,
    relational: encounters[encounter],
    narrative: houseStrategy(training),
    route(play, run) {
      const choices = routeChoices(run.map.graph, run.map.visitedNodeIds);
      return randomPolicy.route(atNode(play, run, "route"), run, choices[route]);
    },
  };
}
