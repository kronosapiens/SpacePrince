import { expect, it } from "vitest";
import { getScenario } from "@/data/narrative-scenarios";
import { narrativeOptions, playEncounter, relationalActions, type PlayContext, type Policy } from "@/eval/play";
import { player, TRAININGS, type Training } from "@/eval/reference";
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
    const policy = player(name, "develop", "rush");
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

it("breaks exact ties across all assignments independently of turn draws", () => {
  const run = beginRun(1);
  const scenario = getScenario("house-04-sagittarius");
  run.encounter = beginNarrativeEncounter({ run, house: scenario.house, scenarioId: scenario.scenarioId });
  const offers = narrativeOptions(run, prince, scenario);
  // Six singles and 42 pairs each buy 24 Constitution for 24 Health.
  for (const name of ENCOUNTERS) {
    const develop = player(name, "develop", "rush");
    const play = context(develop, () => 0.99);
    expect(develop.narrative(play, run, offers)).toMatchObject({ optionId: "second", selection: { chosen: "Venus", partner: "Jupiter" } });
    play.trial.gameSeed = 18;
    expect(develop.narrative(play, run, offers)).toMatchObject({ optionId: "first", selection: { chosen: "Venus" } });
  }
});

it.each([false, true])("switches from preserving Health to developing above half the unlocked chart (draft %s)", (draft) => {
  const prince = createStubPrince({ numRelationalEncounters: 1 });
  const run = beginRun(2); // Livelihood draws B and E in the draft.
  run.encounter = beginNarrativeEncounter({ run, house: 2, scenarioId: "house-02-sagittarius" });
  run.light = 36;
  run.gains.Moon.resolve = 12;
  run.state.Moon.tension = 36; // Dark, with the extra Constitution.
  run.state.Mercury.tension = 18; // 54 Health left of a combined 108.
  const choose = (training: Training) =>
    playEncounter({ ...context(player("greedy", training, "rush", draft)), prince }, run);

  const preserve = choose("preserve");
  expect(preserve.gains).toEqual(run.gains);
  expect(preserve.state).toEqual(run.state);
  expect(choose("develop")).toMatchObject({
    light: draft ? 36 : 0, gains: { Mercury: { resolve: 24 } }, state: { Mercury: { tension: 54 } },
  });
  expect(choose("adapt")).toEqual(preserve);
  run.state.Mercury.tension--;
  expect(choose("adapt")).toEqual(choose("develop"));
  run.state.Mercury.tension = 66; // The draft still allows paying the last 6 Health.
  expect(choose("develop").gains).toEqual(run.gains);
});

it("breaks a Health tie with training, even when the chosen payer goes dark", () => {
  const prince = createStubPrince({ numRelationalEncounters: 2 });
  const run = beginRun(8); // XII draws D and A. Both cost 12 Health, only D teaches Healing.
  run.encounter = beginNarrativeEncounter({ run, house: 12, scenarioId: "house-12-sagittarius" });
  run.state.Moon.tension = 12;
  run.state.Venus.tension = 48;
  for (const training of TRAININGS) {
    const next = playEncounter({ ...context(player("greedy", training, "rush", true)), prince }, run);
    expect(next.gains.Venus.testimony).toBe(12);
    // The seeded tie picks the Moon even though Mercury could pay and stay lit.
    expect(next.map.outcomes[run.map.currentNodeId]!.combusts).toEqual(["Moon"]);
  }
});

it("keeps Light at Labor when Health and stat gains tie", () => {
  const prince = createStubPrince({ numRelationalEncounters: 1 });
  const run = beginRun(1);
  run.light = 12;
  run.encounter = beginNarrativeEncounter({ run, house: 6, scenarioId: "house-06-sagittarius" });
  const offers = narrativeOptions(run, prince, getScenario(run.encounter.scenarioId), true);
  // Without the Light tiebreaker this seed picks B.
  expect(offers.map(({ option, resolve }) => [option.id, resolve({}).light])).toEqual([["B", 0], ["F", 12]]);
  for (const training of TRAININGS) {
    const policy = player("greedy", training, "rush", true);
    expect(policy.narrative({ ...context(policy), prince }, run, offers).optionId).toBe("F");
  }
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
  expect(path(context(player("defensive", "develop", "rush")))).toEqual(["1C", "3C", "5C", "7C"]);
  const explored = path(context(player("defensive", "develop", "explore")));
  expect(explored).toHaveLength(10);
  expect(path(context(player("greedy", "preserve", "explore"), () => 0.99))).toEqual(explored);
});

it("weights a fork by complete tied paths", () => {
  const { graph } = beginRun(1, 46).map;
  // One shortest path via 3C, two via 4L (continuing to 5C or 6L).
  expect(routeChoices(graph, ["1C", "2L"]).rush).toEqual(["3C", "4L", "4L"]);
});
