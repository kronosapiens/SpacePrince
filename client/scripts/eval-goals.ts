import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { METHOD, summarizeStudy } from "@/eval/goals";
import { renderEvaluation } from "@/eval/goals-report";
import { runStudy, studyOptions } from "@/eval/study";
import { sourceState } from "./eval-source";

const { values: args } = parseArgs({ options: {
  "new-prince": { type: "boolean", default: false }, quick: { type: "boolean", default: false },
  seed: { type: "string" }, out: { type: "string" },
} });
const seed = args.seed === undefined ? undefined : Number(args.seed);
if (seed !== undefined && (!args.seed?.trim() || seed < 0 || !Number.isSafeInteger(seed) || !Number.isSafeInteger(seed + 3))) {
  throw new Error("Use a nonnegative integer master seed");
}
const options = studyOptions({ newPrince: args["new-prince"], quick: args.quick, seed });
const out = args.out ?? join("eval-results",
  `goals-v${METHOD}-${seed ?? "reference"}${options.newPrince ? "-new-prince" : ""}${args.quick ? "-quick" : ""}`);
const { revision, diff } = sourceState();
const total = options.seeds.length * options.charts + options.sequenceSeeds.length * options.sequences;
const study = runStudy(options, (done) => {
  if (done % 5 === 0) process.stderr.write(`\r${done}/${total} charts`);
});
process.stderr.write("\n");
const report = { method: METHOD, options, revision, dirty: !!diff, ...summarizeStudy(study, options) };
const markdown = renderEvaluation(report);
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
writeFileSync(join(out, "report.md"), markdown);
writeFileSync(join(out, "source.diff"), diff);
process.stdout.write(markdown);
process.stderr.write(`Wrote ${out}\n`);
