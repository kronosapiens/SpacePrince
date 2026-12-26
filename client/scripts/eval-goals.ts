import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { METHOD, summarizeStudy } from "@/eval/goals";
import { renderEvaluation, type Report } from "@/eval/goals-report";
import { runStudy, studyOptions } from "@/eval/study";
import { sourceState } from "./eval-source";

const { values: args } = parseArgs({ options: {
  "new-prince": { type: "boolean", default: false }, quick: { type: "boolean", default: false },
  "draft-houses": { type: "boolean", default: false },
  seed: { type: "string" }, out: { type: "string" },
} });
const seed = args.seed === undefined ? undefined : Number(args.seed);
if (seed !== undefined && (!args.seed?.trim() || seed < 0 || !Number.isSafeInteger(seed) || !Number.isSafeInteger(seed + 1))) {
  throw new Error("Use a nonnegative integer master seed");
}
const options = studyOptions({ newPrince: args["new-prince"], quick: args.quick, seed });
const draftHouses = args["draft-houses"];
const out = args.out ?? join("eval-results",
  `goals-v${METHOD}-${seed ?? "reference"}${options.newPrince ? "-new-prince" : ""}${draftHouses ? "-draft-houses" : ""}${args.quick ? "-quick" : ""}`);
const { revision, diff } = sourceState();
const total = options.seeds.length * options.charts;
const starts = runStudy(options, (done) => {
  if (done % 5 === 0) process.stderr.write(`\r${done}/${total} charts`);
}, draftHouses);
process.stderr.write("\n");
const report: Report = { method: METHOD, options, draftHouses, revision, dirty: !!diff, starts, summary: summarizeStudy(starts, options) };
const markdown = renderEvaluation(report);
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 2) + "\n");
writeFileSync(join(out, "report.md"), markdown);
writeFileSync(join(out, "source.diff"), diff);
process.stdout.write(markdown);
process.stderr.write(`Wrote ${out}\n`);
