import { getAspects } from "@/game/aspects";
import { runChart } from "@/game/chart";
import { remainingResolve } from "@/game/combust";
import { restorePrice } from "@/game/crossing";
import { eligibleNext, TERMINAL_NODE_ID } from "@/game/map-gen";
import { narrativeContext, previewOption, TRAINING_STATS } from "@/game/narrative";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { hashString, mulberry32, pickWeighted } from "@/game/rng";
import { MAPS_PER_RUN } from "@/game/run";
import { resolveTurn } from "@/game/turn";
import type { NarrativeEncounter, RelationalEncounter } from "@/game/types";
import { encountersToExit } from "./planning";
import { best, POLICIES } from "./policies";
import type { NarrativeChoice, Policy } from "./play";

const WEIGHTS = {
  planned: { resolve: 100, testimony: 60, affliction: 34 },
  healing: { resolve: 60, testimony: 100, affliction: 34 },
  damage: { resolve: 60, testimony: 34, affliction: 100 },
};

interface ReferenceOptions {
  attack?: boolean;
  immediate?: boolean;
  training?: keyof typeof WEIGHTS | "random" | "skip";
  rush?: boolean;
}

/** Someone new to the game. Both players make the same random choices at the
 *  same node, and neither thinks about their own Health. */
export function simplePolicy({ attack }: Pick<ReferenceOptions, "attack"> = {}): Policy {
  return {
    route(play, run, nodes) {
      const { chartSeed, gameSeed } = play.trial;
      return pickWeighted(nodes, mulberry32(hashString(`simple_route_${chartSeed}_${gameSeed}_${run.mapsCompleted + 1}_${run.map.currentNodeId}`)));
    },
    relational: attack ? POLICIES.aggressive.relational : (play, run, actions) =>
      best(actions, ({ planet, verb }) => [resolveTurn(run, play.prince.chart, planet, verb, () => 0)!.log.lightGain], play.rng),
    narrative: referencePolicy({ training: "random" }).narrative,
  };
}

/** Matched comparisons use identical decisions outside the part being studied. */
export function referencePolicy({ attack, immediate, training = "planned", rush }: ReferenceOptions = {}): Policy {
  return {
    route(play, run, nodes) {
      if (run.mapsCompleted < 3) return POLICIES["narrative-immediate"].route(play, run, nodes);
      const { map } = run;
      // Count relational encounters on visible paths, preferring fewer stops on ties.
      function score(id: string, visited: string[]): number {
        if (id === TERMINAL_NODE_ID) return 0;
        const path = [...visited, id];
        const next = eligibleNext(map.graph, id, path);
        return (map.rolledNodes[id]!.kind === "relational" ? 100 : 0) - 1
          + Math.max(...next.map((n) => score(n, path)));
      }
      const { chartSeed, gameSeed } = play.trial;
      const rng = mulberry32(hashString(`difficulty_route_${chartSeed}_${gameSeed}_${run.mapsCompleted + 1}_${map.currentNodeId}`));
      return best(nodes, (n) => [rush ? -encountersToExit(map, n) : score(n, map.visitedNodeIds)], rng);
    },
    relational(play, run, actions) {
      if (immediate) return POLICIES.light.relational(play, run, actions);
      const { chart } = play.prince;
      const { planets } = runChart(chart, run);
      const { roster } = run.encounter as RelationalEncounter;
      const weight = run.mapsCompleted === MAPS_PER_RUN - 1 ? 3 : 1;
      const candidates = attack ? actions.filter((a) => a.verb === "Affliction") : actions;
      return best(candidates, ({ planet, verb }) => {
        const result = resolveTurn(run, chart, planet, verb, () => 0)!;
        const reward = attack
          ? Object.values(result.encounter.opponentState).reduce((sum, s) => sum + s.tension, 0)
          : result.log.lightGain;
        let lit = 0, health = 0;
        for (const p of roster) {
          const remaining = remainingResolve(planets[p], result.run.state[p]);
          if (remaining > 0) lit++;
          health += remaining;
        }
        return [Number(lit > 0), reward + weight * (health + 48 * lit), reward, lit, health];
      }, play.rng);
    },
    narrative(play, run, options) {
      const leave = { optionId: "leave", selection: {} };
      const offers = options.filter(({ option }) => option.exchange);
      if (training === "skip" || !offers.length) return leave;
      const map = run.mapsCompleted + 1;
      if (training === "random") {
        // Sample the offer first so an option with more legal pairs has no advantage.
        const rng = mulberry32(hashString(`training_${play.trial.gameSeed}_${map}_${run.map.currentNodeId}`));
        const { option, selections } = pickWeighted(offers, rng);
        return { optionId: option.id, selection: pickWeighted(selections, rng) };
      }
      const weights = WEIGHTS[training];
      const { house } = run.encounter as NarrativeEncounter;
      const ctx = narrativeContext(play.prince, run, house);
      const aspects = getAspects(play.prince.chart);
      let total = 0;
      const planets = new Map(ctx.unlocked.map((p) => {
        const stats = getEffectiveStatsFromPlacement(ctx.placements[p]);
        const health = stats.resolve - run.state[p].tension;
        total += health;
        const links = aspects.filter((a) => a.from === p && ctx.unlocked.includes(a.to))
          .reduce((sum, a) => sum - a.num / a.den, 0);
        return [p, { stats, health, links }];
      }));
      const favorHealth = map > 5 || total < ctx.unlocked.length * 36;
      let choice: NarrativeChoice = leave;
      let highest = -Infinity;
      for (const { option, selections } of offers) {
        for (const selection of selections) {
          const preview = previewOption(run, ctx, option, selection);
          if (!preview.ok) throw new Error("Illegal training selection");
          const next = preview.success;
          let value = -(run.light - next.light) * 0.55;
          let paid = 0;
          for (const role of ["chosen", "partner"] as const) {
            const p = selection[role];
            if (!p) continue;
            const { stats, health, links } = planets.get(p)!;
            const before = run.gains[p], after = next.gains[p];
            const cost = next.state[p].tension - run.state[p].tension - (after.resolve - before.resolve);
            const price = option.exchange![role]!.health;
            if (price !== "all") value += price - cost;
            paid += cost;
            for (const stat of TRAINING_STATS) {
              const gain = after[stat] - before[stat];
              if (gain > 0) {
                const weight = weights[stat] * (favorHealth && stat !== "resolve" ? 0.5 : 1);
                const target = stat === "resolve" ? 24 * links - stats.resolve : health - stats[stat] - 24 * links;
                value += weight * gain / 12 + target / 7;
                if (house === 7 && !health) value -= 14;
              }
              if (gain < 0 && health) value -= 12;
            }
            if (cost && health - cost <= 12) value -= 10;
          }
          // At XII sacrifice only a nearly dark planet, or keep enough Light for one restore.
          if (house === 12) {
            if (option.id === "first") {
              if (paid > 12) continue;
              value -= paid * 3 + 24;
            } else if (map === MAPS_PER_RUN || next.light < restorePrice(run.mapsCompleted)) continue;
          }
          if (value > highest) {
            highest = value;
            choice = { optionId: option.id, selection };
          }
        }
      }
      return choice;
    },
  };
}
