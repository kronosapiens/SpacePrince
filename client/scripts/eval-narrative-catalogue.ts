/** Inspect house choices in fixed states and play runs across all rising signs. */
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { HOUSE_OFFERS, RESPONSES } from "@/data/house-offers";
import { HOUSES } from "@/data/houses";
import { NARRATIVE_SCENARIOS } from "@/data/narrative-scenarios";
import { aggregate } from "@/eval/aggregate";
import { batchTrials, chartSeed, SEED_DERIVATIONS } from "@/eval/batch";
import { snapshot } from "@/eval/play";
import { POLICIES, type Strategy } from "@/eval/policies";
import { runTrial } from "@/eval/runner";
import { seededChart } from "@/game/chart";
import { SIGNS } from "@/game/data";
import { joyPresent, narrativeContext } from "@/game/narrative";
import { CATALOGUE_STATES, catalogueState, narrativeMeasures, narrativeOutcomes } from "../tests/narrative-catalogue-fixtures";
import { sourceState } from "./eval-source";

const { values: args } = parseArgs({ options: {
  out: { type: "string" },
  "menus-only": { type: "boolean", default: false },
} });
const menusOnly = args["menus-only"];
const out = resolve(args.out ?? (menusOnly ? "eval-results/narrative-menus" : "eval-results/narrative-catalogue"));
const tiers = [0, 32];
if (menusOnly && tiers.some((tier) => existsSync(join(out, `runs-${tier}.jsonl`)))) {
  throw new Error("Choose a separate --out directory for menus to preserve existing runs");
}
mkdirSync(out, { recursive: true });
const startingEncounters = menusOnly ? [] : tiers;
for (const tier of startingEncounters) {
  for (const file of [`runs-${tier}.jsonl`, `visits-${tier}.json`, `report-${tier}.json`]) rmSync(join(out, file), { force: true });
}
const write = (name: string, value: unknown) => writeFileSync(join(out, name), `${JSON.stringify(value, null, 2)}\n`);
const { revision, diff } = sourceState();
const options = { seed: 20261022, chartsPerSign: 2, runs: 5, strategies: ["random", "survival", "light"] as Strategy[], strategySeed: 0 };
const counts = new Map(SIGNS.map((sign) => [sign, 0]));
const cohort = [];
for (let index = 0; cohort.length < SIGNS.length * options.chartsPerSign; index++) {
  const seed = chartSeed(options.seed, index), sign = seededChart(seed).ascendantSign;
  if (counts.get(sign)! >= options.chartsPerSign) continue;
  cohort.push({ index, chartSeed: seed, sign });
  counts.set(sign, counts.get(sign)! + 1);
}
const seeds = new Set(cohort.map((row) => row.chartSeed));
const trials = batchTrials({ ...options, charts: cohort.at(-1)!.index + 1 }).filter((trial) => seeds.has(trial.chartSeed));
write("config.json", {
  options, startingEncounters, revision,
  selection: "First two charts of each rising sign in the seededChart batch sequence, preserving original chart and game seeds.",
  cohort, seedDerivations: SEED_DERIVATIONS, states: CATALOGUE_STATES, nodeVersion: process.version,
});
writeFileSync(join(out, "source.diff"), diff);
write("scenes.json", NARRATIVE_SCENARIOS);
write("rows.json", HOUSE_OFFERS);

const menus = CATALOGUE_STATES.flatMap((sample) => NARRATIVE_SCENARIOS.map((scene) => {
  const { prince, run } = catalogueState(scene, sample), ctx = narrativeContext(prince, run, scene.house);
  const before = narrativeMeasures(prince, run), outcomes = narrativeOutcomes(prince, run);
  if (!outcomes.length) throw new Error(`Unplayable scene: ${scene.scenarioId}/${sample.name}`);
  return {
    state: sample.name, scenarioId: scene.scenarioId, house: scene.house, sign: scene.sign, before,
    occupants: ctx.occupants, joy: joyPresent(ctx),
    choices: outcomes.map(({ option, selection, joy, after }) => ({
      optionId: option.id, selection, joy, offer: option.offer,
      after, lightDelta: after.light - before.light, capacityDelta: after.capacity - before.capacity,
    })),
  };
}));
writeFileSync(join(out, "menus.jsonl"), menus.map((row) => JSON.stringify(row)).join("\n") + "\n");
const menuLines = ["# Complete narrative menus", "", "Each scene lists all possible responses and their effects.",
  "`menus.jsonl` shows the legal selections and outcomes for the responses drawn in each named state.", ""];
for (const scene of NARRATIVE_SCENARIOS) {
  menuLines.push(`## ${scene.scenarioId}`, "", scene.text.replace(/([.!?][”"]?)\s+/g, "$1\n"), "", "| ID | Response | Effects |", "| --- | --- | --- |");
  const { offers, joy } = HOUSE_OFFERS[scene.house - 1]!;
  for (const id of [...RESPONSES, "joy"] as const) {
    const offer = id === "joy" ? joy : offers[id];
    if (!offer) continue;
    const effects = offer.lightCost || offer.planets.length ? `\`${JSON.stringify(offer)}\`` : "No change";
    menuLines.push(`| ${id} | ${scene.lines[id]} | ${effects} |`);
  }
  menuLines.push("");
}
writeFileSync(join(out, "menus.md"), menuLines.join("\n"));

for (const starting of startingEncounters) {
  const records = trials.map((trial, index) => {
    const policy = POLICIES[trial.strategy], routes: unknown[] = [];
    const record = runTrial(trial, { ...policy, route(play, run, nodeIds) {
      const chosen = policy.route(play, run, nodeIds);
      routes.push({ map: run.mapsCompleted + 1, from: run.map.currentNodeId, chosen,
        offered: nodeIds.map((nodeId) => ({ nodeId, content: run.map.rolledNodes[nodeId] ?? { kind: "crossing" } })), ...snapshot(run) });
      return chosen;
    } }, { startingLifetimeRelationalEncounterCount: starting });
    if ((index + 1) % 30 === 0) process.stderr.write(`Starting ${starting}: ${index + 1}/${trials.length}\n`);
    return { ...record, routes };
  });
  writeFileSync(join(out, `runs-${starting}.jsonl`), records.map((record) => JSON.stringify(record)).join("\n") + "\n");
  write(`report-${starting}.json`, aggregate(records, options.seed));
  write(`visits-${starting}.json`, options.strategies.map((strategy) => {
    const rows = records.filter((record) => record.trial.strategy === strategy);
    const entries = rows.flatMap((row) => row.steps.filter((step) => step.kind === "enter" && step.encounter === "narrative"));
    return { strategy, runs: rows.length, completed: rows.filter((row) => row.summary.endReason === "completion").length,
      meanLight: rows.reduce((sum, row) => sum + row.summary.light, 0) / rows.length, narrativeVisits: entries.length,
      byHouse: Object.fromEntries(HOUSES.map(({ num }) => [num, entries.filter((step) =>
        step.kind === "enter" && step.encounter === "narrative" && step.house === num).length])) };
  }));
}
process.stderr.write(`Wrote ${out}\n`);
