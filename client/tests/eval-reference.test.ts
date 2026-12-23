import { expect, it } from "vitest";
import { getScenario } from "@/data/narrative-scenarios";
import { narrativeOptions, relationalActions, type PlayContext, type Policy } from "@/eval/play";
import { referencePolicy, simplePolicy } from "@/eval/reference";
import { PLANETS } from "@/game/data";
import { beginNarrativeEncounter, beginRelationalEncounter } from "@/game/encounter";
import { getEffectiveStats } from "@/game/relational";
import { beginRun } from "@/game/run";
import { relationalTurnRng, resolveTurn } from "@/game/turn";
import { createStubPrince } from "./fixtures";

const prince = createStubPrince();
const context = (policy: Policy, rng = () => 0): PlayContext => ({
  trial: { chartSeed: 7, gameSeed: 1, strategy: "light-encounters", strategySeed: 0 },
  prince, policy, rng, turnRng: relationalTurnRng,
});

it("accepts less Light to keep the chart lit while the immediate control takes the largest reward", () => {
  const run = beginRun(1);
  for (const p of PLANETS) run.state[p].tension = getEffectiveStats(prince.chart, p).resolve - 6;
  const encounter = beginRelationalEncounter({ run, opponentSeed: 19, lifetimeRelationalEncounterCount: prince.numRelationalEncounters });
  const actions = relationalActions(run, prince.chart, encounter);
  const choose = (policy: Policy) => policy.relational(context(policy), { ...run, encounter }, actions);
  // Venus keeps seven lit and earns 42 Light by healing or 30 by attacking.
  // Mars earns 48 but costs one planet.
  expect(choose(referencePolicy())).toEqual({ planet: "Venus", verb: "Testimony" });
  expect(choose(referencePolicy({ immediate: true }))).toEqual({ planet: "Mars", verb: "Affliction" });
  expect(choose(referencePolicy({ attack: true }))).toEqual({ planet: "Venus", verb: "Affliction" });
});

it("can vary the training priority on the same three offers at Self", () => {
  const run = beginRun(1);
  const scenario = getScenario("house-01-sagittarius");
  run.encounter = beginNarrativeEncounter({ run, house: 1, scenarioId: scenario.scenarioId });
  const offers = narrativeOptions(run, prince, scenario);
  const choose = (policy: Policy) => policy.narrative(context(policy), run, offers).optionId;
  expect(choose(referencePolicy())).toBe("first");
  expect(choose(referencePolicy({ training: "healing" }))).toBe("second");
  expect(choose(referencePolicy({ training: "damage" }))).toBe("third");
  expect(choose(referencePolicy({ training: "skip" }))).toBe("leave");
});

it("sends both simple players down the same route, one always attacking and one taking the most immediate Light", () => {
  const ruler = simplePolicy(), attacker = simplePolicy({ attack: true });
  const run = beginRun(1);
  const nodes = ["a", "b", "c", "d", "e", "f"];
  expect(attacker.route(context(attacker, () => 0.99), run, nodes)).toBe(ruler.route(context(ruler), run, nodes));

  const encounter = beginRelationalEncounter({ run, opponentSeed: 19, lifetimeRelationalEncounterCount: prince.numRelationalEncounters });
  const actions = relationalActions(run, prince.chart, encounter);
  const choose = (policy: Policy) => policy.relational(context(policy), { ...run, encounter }, actions);
  const light = ({ planet, verb }: typeof actions[number]) => resolveTurn({ ...run, encounter }, prince.chart, planet, verb, () => 0)!.log.lightGain;
  expect(choose(attacker).verb).toBe("Affliction");
  expect(light(choose(ruler))).toBe(Math.max(...actions.map(light)));
});
