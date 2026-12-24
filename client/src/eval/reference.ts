import { runChart } from "@/game/chart";
import { newlyCombusted } from "@/game/combust";
import { hashString, mulberry32 } from "@/game/rng";
import { resolveTurn } from "@/game/turn";
import type { Run } from "@/game/types";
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

export const TRAININGS = ["skip", "train"] as const;
export type Training = typeof TRAININGS[number];

const skip = () => ({ optionId: "leave", selection: {} });
const train: Policy["narrative"] = (play, run, options) => {
  const offers = options.filter(({ option }) => option.exchange);
  return offers.length ? randomPolicy.narrative(atNode(play, run, "house"), run, offers) : skip();
};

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

export function player(encounter: keyof typeof encounters, training: Training, route: Route): Policy {
  return {
    relational: encounters[encounter],
    narrative: training === "train" ? train : skip,
    route(play, run) {
      const choices = routeChoices(run.map.graph, run.map.visitedNodeIds);
      return randomPolicy.route(atNode(play, run, "route"), run, choices[route]);
    },
  };
}
