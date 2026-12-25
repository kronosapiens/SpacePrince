import { expect, it } from "vitest";
import { getScenario } from "@/data/narrative-scenarios";
import { narrativeOptions, relationalActions, type PlayContext, type Policy } from "@/eval/play";
import { player } from "@/eval/reference";
import { routeChoices } from "@/eval/routes";
import { ENCOUNTERS, type Encounter } from "@/eval/study";
import { PLANETS } from "@/game/data";
import { beginNarrativeEncounter, beginRelationalEncounter } from "@/game/encounter";
import { eligibleNext, TERMINAL_NODE_ID } from "@/game/map-gen";
import { getEffectiveStats } from "@/game/relational";
import { beginRun } from "@/game/run";
import { relationalTurnRng } from "@/game/turn";
import { createStubPrince } from "./fixtures";

const prince = createStubPrince();
const context = (policy: Policy, rng = () => 0): PlayContext => ({
  trial: { chartSeed: 7, gameSeed: 1, strategy: "light-encounters", strategySeed: 0 },
  prince, policy, rng, turnRng: relationalTurnRng,
});

function woundedChart(opponentSeed: number) {
  const run = beginRun(1);
  for (const p of PLANETS) run.state[p].tension = getEffectiveStats(prince.chart, p).resolve - 6;
  const encounter = beginRelationalEncounter({ run, opponentSeed, lifetimeRelationalEncounterCount: prince.numRelationalEncounters });
  const actions = relationalActions(run, prince.chart, encounter);
  return (name: Encounter) => {
    const policy = player(name, "train", "rush");
    return policy.relational(context(policy), { ...run, encounter }, actions);
  };
}

it("distinguishes Damage, immediate Light and keeping planets lit", () => {
  const choose = woundedChart(0);
  // Venus keeps seven lit and earns 43 Light by healing or zero by attacking.
  // Mercury earns 46 by healing but costs one planet.
  expect(choose("aggressive")).toEqual({ planet: "Venus", verb: "Affliction" });
  expect(choose("greedy")).toEqual({ planet: "Mercury", verb: "Testimony" });
  expect(choose("cautious")).toEqual({ planet: "Venus", verb: "Testimony" });
});

it("lets Greedy break a Light tie with net healing even when a planet goes dark", () => {
  const choose = woundedChart(23);
  // All attacks earn 36 Light. Mercury restores 168 Health and loses 6 through propagation.
  // Venus restores 74 and keeps every planet lit.
  expect(choose("greedy")).toEqual({ planet: "Mercury", verb: "Affliction" });
  expect(choose("cautious")).toEqual({ planet: "Venus", verb: "Affliction" });
});

it("lets Defensive prioritize net Health and use Light to break ties", () => {
  const choose = woundedChart(55);
  // Either Mercury reply nets 120 Health, but only Healing earns Light (60).
  // Venus nets 60 Health and earns 78 Light.
  expect(choose("defensive")).toEqual({ planet: "Mercury", verb: "Testimony" });
  expect(choose("greedy")).toEqual({ planet: "Venus", verb: "Testimony" });
});

it("samples a legal offer before its planets, independently of turn draws", () => {
  const run = beginRun(1);
  const scenario = getScenario("house-04-sagittarius");
  run.encounter = beginNarrativeEncounter({ run, house: scenario.house, scenarioId: scenario.scenarioId });
  const offers = narrativeOptions(run, prince, scenario);
  // Home offers six single planets and 42 pairs. The first draw (0.46) selects the single offer.
  for (const name of ENCOUNTERS) {
    const train = player(name, "train", "rush");
    const skip = player(name, "skip", "rush");
    const play = context(train, () => 0.99);
    expect(skip.narrative(context(skip), run, offers)).toEqual({ optionId: "leave", selection: {} });
    expect(train.narrative(play, run, offers)).toEqual({ optionId: "first", selection: { chosen: "Sun" } });
    play.trial.gameSeed = 2;
    expect(train.narrative(play, run, offers)).toEqual({ optionId: "second", selection: { chosen: "Mars", partner: "Venus" } });
  }
});

it("takes the sacrifice at XII when legal and leaves when only the Moon is unlocked", () => {
  const run = beginRun(1);
  const scenario = getScenario("house-12-sagittarius");
  run.encounter = beginNarrativeEncounter({ run, house: scenario.house, scenarioId: scenario.scenarioId });
  const train = player("greedy", "train", "rush");
  const choose = (p: typeof prince) => train.narrative({ ...context(train), prince: p }, run, narrativeOptions(run, p, scenario));
  expect(choose(prince).optionId).toBe("first");
  expect(choose(createStubPrince({ numRelationalEncounters: 0 }))).toEqual({ optionId: "leave", selection: {} });
});

it("follows matching shortest and longest legal paths independently of turn and training choices", () => {
  function path(play: PlayContext) {
    const run = beginRun(1, 46); // One node on odd layers and two on even layers.
    const { map } = run;
    while (map.currentNodeId !== TERMINAL_NODE_ID) {
      const nodes = eligibleNext(map.graph, map.currentNodeId, map.visitedNodeIds);
      const next = play.policy.route(play, run, nodes);
      expect(nodes).toContain(next);
      map.visitedNodeIds.push(next);
      map.currentNodeId = next;
    }
    return map.visitedNodeIds;
  }
  expect(path(context(player("defensive", "train", "rush")))).toEqual(["1C", "3C", "5C", "7C"]);
  const explored = path(context(player("defensive", "train", "explore")));
  expect(explored).toHaveLength(10);
  expect(path(context(player("greedy", "skip", "explore"), () => 0.99))).toEqual(explored);
});

it("weights a fork by complete tied paths", () => {
  const { graph } = beginRun(1, 46).map;
  // One shortest path via 3C, two via 4L (continuing to 5C or 6L).
  expect(routeChoices(graph, ["1C", "2L"]).rush).toEqual(["3C", "4L", "4L"]);
});
