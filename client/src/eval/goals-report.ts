import type { Interval } from "./aggregate";
import { TARGETS, targetText, type summarizeStudy } from "./goals";
import type { StrategyName, StudyOptions } from "./study";

type Report = ReturnType<typeof summarizeStudy> & {
  method: number; options: StudyOptions; revision: string; dirty: boolean;
};

const num = (value: number | null) => value === null ? "n/a" : value.toFixed(1);
const whole = (value: number | null) => value === null ? "n/a" : Math.round(value).toLocaleString("en-US");
const labels: Record<StrategyName, string> = {
  ruler: "Skilled ruler player", attack: "Skilled attacker", random: "Random training", skip: "No training",
  noRecovery: "No paid restores", immediate: "Immediate Light", healing: "Favor Healing", damage: "Favor Damage",
  rush: "Rush from IV", simpleRuler: "Simple ruler player", simpleAttack: "Simple attacker",
  coveredRuler: "Simple ruler player, missed restores covered", coveredAttack: "Simple attacker, missed restores covered",
};

function result({ value, ci }: { value: number | null; ci: Interval }, format: typeof num, unit = ""): string {
  if (value === null) return "n/a";
  return `${format(value)}${unit} (${format(ci.low)}${ci.low < 0 ? " to " : "–"}${format(ci.high)})`;
}

export function renderEvaluation({ method, options, revision, dirty, rows, distance, detail }: Report) {
  const { newPrince, seeds, sequenceSeeds, games } = options;
  const charts = options.charts * seeds.length;
  const lines = [
    `# Space Prince evaluation v${method}: ${newPrince ? "new Princes" : "full charts"}`, "",
    `${revision.slice(0, 8)}${dirty ? " (working tree)" : ""} · seeds ${[...seeds, ...sequenceSeeds].join(", ")}`, "",
    `Each strategy plays ${whole(charts * games)} games (${charts} charts, ${games} games each).`
      + (newPrince ? ` Learning follows ${options.sequences * sequenceSeeds.length} more Princes over three runs.` : ""),
    `${newPrince ? "Light, Survival and Learning" : "Light and Survival"} use simple players, who pick routes and house exchanges at random.`,
    "Training and mean final Light use the skilled ruler player.", "",
    `Mean final Light: ${result(detail.light, whole)}`, "",
    "| Category | Measure | Result (95% CI) | Target |", "| --- | --- | ---: | ---: |",
  ];
  let shown = "";
  for (const row of rows) {
    const { group, label } = TARGETS[row.goal];
    const value = row.goal === "lightRatio" ? result(row, num, "×") : result(row, whole, "%");
    lines.push(`|${group === shown ? "" : ` **${group}**`} | ${label} | ${value} | ${targetText(row.goal)} |`);
    shown = group;
  }
  if (rows.some((r) => r.value === null)) lines.push("", "n/a means the ruler players had no lead to explain, and it counts as a full miss.");
  lines.push("", `**Distance from targets: ${result(distance, num)}**, lower is better · ${distance.parts.map((p) => p.group + " " + num(p.distance)).join(" · ")}`,
    "", "## In detail", "",
    `The simple ruler player's lead in reaching map IV is ${num(detail.gap)} points, or ${num(detail.coveredGap)} with missed restores covered.`,
    `Buying restores earns the skilled ruler player ${num(detail.recoveryGain)}% more Light.`, "",
    "| Strategy | Mean Light | Median | P90 | Median turns | Lost I (%) | Reach IV (%) | Reach VII (%) | Finish (%) |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |");
  for (const s of detail.strategies) {
    const light = [s.light, s.median, s.p90].map(whole), rates = [s.turns, s.openingLoss, s.reachIV, s.reachVII, s.completion].map(num);
    lines.push(`| ${labels[s.name]} | ${[...light, ...rates].join(" | ")} |`);
  }
  lines.push("", "| Map | Skilled ruler encounters | Light per encounter | Net Health lost per encounter |", "| ---: | ---: | ---: | ---: |");
  for (const m of detail.progression) lines.push(`| ${m.map} | ${whole(m.encounters)} | ${whole(m.light)} | ${num(m.healthLost)} |`);
  return lines.join("\n") + "\n";
}
