import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { METHOD } from "@/eval/goals";
import { renderComparison, type Report } from "@/eval/goals-report";

function readReport(directory: string): Report {
  const report: Report = JSON.parse(readFileSync(join(directory, "report.json"), "utf8"));
  if (report.method !== METHOD) throw new Error(`Rerun ${directory} with evaluation method v${METHOD}.`);
  return report;
}

const args = process.argv.slice(2);
if (args.length !== 2) throw new Error("Usage: pnpm eval:compare BEFORE AFTER");
const before = readReport(args[0]!);
const after = readReport(args[1]!);
if (!isDeepStrictEqual(before.options, after.options)) {
  throw new Error("Paired comparisons require the same starting roster, seeds and sample sizes.");
}
process.stdout.write(renderComparison(before, after));
