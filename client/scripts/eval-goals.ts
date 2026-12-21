import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { METHOD, summarizeStudy } from "@/eval/goals";
import { renderEvaluation } from "@/eval/goals-report";
import { runStudy, studyOptions } from "@/eval/study";
import { sourceState } from "./eval-source";

const { values: args } = parseArgs({ options: {
  quick: { type: "boolean", default: false }, seed: { type: "string" },
  out: { type: "string" }, compare: { type: "string" },
} });
const seed = args.seed === undefined ? undefined : Number(args.seed);
if (seed !== undefined && (!args.seed?.trim() || seed < 0 || !Number.isSafeInteger(seed) || !Number.isSafeInteger(seed + 3))) {
  throw new Error("Use a nonnegative integer master seed");
}
const options = studyOptions(args.quick, seed);
const out = args.out ?? join("eval-results", `goals-v${METHOD}-${seed ?? "reference"}${args.quick ? "-quick" : ""}`);
if (args.compare && resolve(args.compare) === resolve(out)) {
  throw new Error("Choose a different --out directory to preserve the comparison report");
}
const previous = args.compare ? JSON.parse(readFileSync(join(args.compare, "report.json"), "utf8")) : undefined;
if (previous && (previous.method !== METHOD || JSON.stringify(previous.options) !== JSON.stringify(options))) {
  throw new Error("Comparison needs the same methodology, seeds and sample sizes");
}
const { revision, diff } = sourceState();
const total = options.seeds.length * options.charts + options.sequenceSeeds.length * options.sequences;
const study = runStudy(options, (done) => {
  if (done % 5 === 0) process.stderr.write(`\r${done}/${total} charts`);
});
process.stderr.write("\n");
const report = { method: METHOD, options, revision, dirty: !!diff, ...summarizeStudy(study) };
const markdown = renderEvaluation(report, previous);
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
writeFileSync(join(out, "report.md"), markdown);
writeFileSync(join(out, "source.diff"), diff);
process.stdout.write(markdown);
process.stderr.write(`Wrote ${out}\n`);
