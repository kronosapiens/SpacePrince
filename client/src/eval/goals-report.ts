import { clusterInterval, resamples } from "./aggregate";
import { TARGETS, targetText, type summarizeStudy } from "./goals";
import type { StrategyName, studyOptions } from "./study";

type Report = ReturnType<typeof summarizeStudy> & {
  method: number; options: ReturnType<typeof studyOptions>; revision: string; dirty: boolean;
};

const num = (value: number | null) => value === null ? "n/a" : value.toFixed(2);
const delta = (a: number, b: number) => (a > b ? "+" : "") + num(a - b);
const source = (r: Report) => r.revision.slice(0, 8) + (r.dirty ? " (working tree)" : "");
const labels: Record<StrategyName, string> = {
  ruler: "Follow ruler", attack: "Always attack", random: "Random training", skip: "No training",
  noRecovery: "No paid recovery", immediate: "Immediate Light", healing: "Favor Healing", damage: "Favor Damage",
  rush: "Rush from IV", coveredRuler: "Ruler with recovery covered", coveredAttack: "Attack with recovery covered",
};

export function renderEvaluation(report: Report, previous?: Report) {
  const { options, rows, distance, parts } = report;
  const charts = options.charts * options.seeds.length;
  const lines = [
    `# Space Prince evaluation v${report.method}`, "",
    `**Distance from targets · ${num(distance)}** (lower is better)${previous ? " · change " + delta(distance, previous.distance) : ""}`, "",
    `${source(report)}${previous ? " compared with " + source(previous) : ""} · seeds ${options.seeds.join(", ")} · ${charts} charts × ${options.games} games per roster`,
    `Sequence seeds ${options.sequenceSeeds.join(", ")} · ${options.sequences * options.sequenceSeeds.length} new Princes`, "",
    parts.map((p) => p.group + " " + num(p.distance)).join(" · "), "",
  ];
  if (options.charts < 120) lines.push("Small sample for screening only.", "");
  for (const [index, detail] of report.details.entries()) {
    const { cohort, strategies, chartLight } = detail;
    const before = previous?.details[index];
    const light = (name: "ruler" | "attack") => strategies.find((s) => s.name === name)!.light;
    lines.push(`**${cohort === "full" ? "Full chart" : "First run"}** · mean final Light per start · ruler ${num(light("ruler"))} · attack ${num(light("attack"))}`);
    if (before) {
      const changes = chartLight.map((v, i) => ({ sum: v - before.chartLight[i]!, count: 1 }));
      const ci = clusterInterval(changes, resamples(charts, options.seeds[0]!));
      lines.push(`Ruler change ${delta(light("ruler"), before.strategies.find((s) => s.name === "ruler")!.light)} (paired 95% interval ${num(ci.low)} to ${num(ci.high)})`);
    }
    lines.push("");
  }
  lines.push("## Targets", "", "| Cohort | Measure | Target | Previous | Current | Shortfall (%) |",
    "| --- | --- | ---: | ---: | ---: | ---: |");
  for (const { cohort, goal, value, error } of rows) {
    const prev = previous?.rows.find((r) => r.cohort === cohort && r.goal === goal);
    lines.push(`| ${cohort} | ${TARGETS[goal].label} | ${targetText(goal)} | ${prev ? num(prev.value) : "—"} | ${num(value)} | ${num(error * 100)} |`);
  }
  if (rows.some((r) => r.value === null)) lines.push("", "An undefined comparison counts as a full miss.",
    "Inspect the denominators before ranking this result.");
  for (const [index, d] of report.details.entries()) {
    const prior = previous?.details[index];
    lines.push("", `## ${d.cohort === "full" ? "Full chart" : "First run"}`, "",
      `Survival gap at IV in percentage points · ordinary ${num(d.gap)} · covered ${num(d.coveredGap)}`,
      `Ruler Light gain from buying recovery (%) · ${num(d.recoveryGain)}`, "",
      "| Strategy | Mean Light | Change | Median | P90 | Median turns | Lost I (%) | Reach IV (%) | Reach VII (%) | Finish (%) |",
      "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
    for (const s of d.strategies) {
      const previousStrategy = prior?.strategies.find((p) => p.name === s.name);
      const change = previousStrategy ? delta(s.light, previousStrategy.light) : "—";
      const stats = [s.median, s.p90, s.turns, s.openingLoss, s.reachIV, s.reachVII, s.completion];
      lines.push(`| ${labels[s.name]} | ${num(s.light)} | ${change} | ${stats.map(num).join(" | ")} |`);
    }
    lines.push("", "| Map | Ruler encounters | Light per encounter | Net Health lost per encounter |", "| ---: | ---: | ---: | ---: |");
    for (const m of d.progression) lines.push(`| ${m.map} | ${m.encounters} | ${num(m.light)} | ${num(m.healthLost)} |`);
  }
  return lines.join("\n") + "\n";
}
