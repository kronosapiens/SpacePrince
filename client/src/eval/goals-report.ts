import { compareStudies, controls, type Comparison, type RatioChange, type Rules, type summarizeStudy } from "./goals";
import { ENCOUNTERS, type Study, type StudyOptions } from "./study";

export interface Report {
  method: number;
  options: StudyOptions;
  revision: string;
  dirty: boolean;
  starts: Study;
  summary: ReturnType<typeof summarizeStudy>;
}

function source(r: Report) {
  const revision = r.revision.slice(0, 8) + (r.dirty ? " (working tree)" : "");
  // Older v10 reports could use either set of house rules at the same revision.
  return "draftHouses" in r ? `${revision} · ${r.draftHouses ? "draft" : "fixed"} houses` : revision;
}
const percent = (n: number) => n.toFixed(1) + "%";
const ratio = (n: number | null) => n === null ? "n/a" : n.toFixed(2) + "×";
const signed = (n: number) => (n > 0 ? "+" : "") + n.toFixed(1);

function heading({ method, options }: Report) {
  const { seeds, newPrince, games } = options;
  const charts = options.charts * seeds.length;
  return [
    `# Space Prince evaluation v${method} · ${newPrince ? "new Princes" : "full charts"}`, "",
    `${charts * games} starts per combination · ${charts} charts × ${games} games · seeds ${seeds.join(", ")}`,
  ];
}

function comparison({ ratio: multiple, higher, tied, difference: { mean, ci } }: Comparison) {
  return `${ratio(multiple)} | ${percent(higher)} | ${percent(tied)} | ${signed(mean)} (${signed(ci.low)} to ${signed(ci.high)})`;
}

const note = "Every start counts, including losses and ties.\nThe 95% intervals resample whole charts.\n";

function contrast(a: string, b: string, fixed: string, rows: string[]) {
  return [
    `## ${a} vs ${b}`, "",
    `| Encounter | ${fixed} | Mean ${a} | Mean ${b} | ${a} / ${b} | ${a} outscores ${b} | Tied | Mean ${a} − ${b} (95% CI) |`,
    "| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...rows, "",
  ];
}

const rules = ({ encounter, recovery, training, route }: Rules) =>
  `${encounter} | ${recovery} | ${training} | ${route}`;

export function renderEvaluation(report: Report) {
  const { strategies, routes, trainings, recoveries, comparisons } = report.summary;
  return [
    ...heading(report), source(report), "",
    "## Mean final Light (mean maps completed)", "",
    "Each cell averages all starts.", "",
    `| Recovery | House strategy | Route | ${ENCOUNTERS.join(" | ")} |`,
    "| --- | --- | --- | ---: | ---: | ---: | ---: |",
    ...controls.map(({ recovery, training, route }) => {
      const cells = strategies.filter((s) => s.recovery === recovery && s.training === training && s.route === route)
        .map((s) => `${s.light.toFixed(1)} (${s.mapsCompleted.toFixed(2)})`);
      return `| ${recovery} | ${training} | ${route} | ${cells.join(" | ")} |`;
    }), "",
    ...contrast("Explore", "Rush", "Recovery | House strategy", routes.map((r) =>
      `| ${r.encounter} | ${r.recovery} | ${r.training} | ${r.explore.toFixed(1)} | ${r.rush.toFixed(1)} | ${comparison(r)} |`)),
    "## House strategies with the same encounter, recovery and route", "",
    "| Encounter | Recovery | Route | A | B | Mean A | Mean B | Mean A / mean B | A outscores B | Tied | Mean A − B (95% CI) |",
    "| --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...trainings.map((t) =>
      `| ${t.encounter} | ${t.recovery} | ${t.route} | ${t.a} | ${t.b} | ${t.meanA.toFixed(1)} | ${t.meanB.toFixed(1)} | ${comparison(t)} |`),
    "",
    ...contrast("Restore", "Save", "House strategy | Route", recoveries.map((r) =>
      `| ${r.encounter} | ${r.training} | ${r.route} | ${r.restore.toFixed(1)} | ${r.save.toFixed(1)} | ${comparison(r)} |`)),
    "## Encounter strategies with the same recovery, house strategy and route", "",
    "| Recovery | House strategy | Route | A | B | Mean A / mean B | A outscores B | Tied | Mean A − B (95% CI) |",
    "| --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: |",
    ...comparisons.map((c) => `| ${c.recovery} | ${c.training} | ${c.route} | ${c.a} | ${c.b} | ${comparison(c)} |`),
    "", note,
    "## Share of starts by maps completed", "",
    "Each run counts once, under the number of maps it completed.",
    "Completing 7 finishes the run.", "",
    "| Encounter | Recovery | House strategy | Route | Mean completed | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |",
    "| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...strategies.map((s) => `| ${rules(s)} | ${s.mapsCompleted.toFixed(2)} | ${s.completed.map(percent).join(" | ")} |`),
    "", "## Mean Light per start", "",
    "Final Light equals earnings plus releases minus house fees and restore costs.", "",
    "| Encounter | Recovery | House strategy | Route | Earnings | Releases | House fees | Restore costs | Final Light |",
    "| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: |",
    ...strategies.map((s) => `| ${rules(s)} | ${[s.earnings, s.releases, s.fees, s.restores, s.light].map((n) => n.toFixed(1)).join(" | ")} |`),
    "",
  ].join("\n");
}

function relative(a: Comparison, b: Comparison, change: RatioChange) {
  const by = (n: number) => (n > 0 ? "+" : "") + n.toFixed(2);
  return [
    `${ratio(a.ratio)} → ${ratio(b.ratio)}`,
    change ? `${by(change.mean)} (${by(change.ci.low)} to ${by(change.ci.high)})` : "n/a",
    `${percent(a.higher)} → ${percent(b.higher)}`,
    `${percent(a.tied)} → ${percent(b.tied)}`,
  ].join(" | ");
}

export function renderComparison(before: Report, after: Report) {
  const changes = compareStudies(before.starts, after.starts, before.options);
  const { routes, trainings, recoveries, comparisons } = before.summary;
  return [
    ...heading(before), `${source(before)} → ${source(after)}`, "",
    "## Relative performance, before → after", "",
    "| Encounter | Recovery | House strategy | Explore / Rush | Change in ratio (95% CI) | Explore outscores Rush | Tied |",
    "| --- | --- | --- | ---: | ---: | ---: | ---: |",
    ...routes.map((r, i) => `| ${r.encounter} | ${r.recovery} | ${r.training} | ${relative(r, after.summary.routes[i]!, changes.routes[i]!)} |`),
    "",
    "| Encounter | Recovery | Route | A | B | Mean A / mean B | Change in ratio (95% CI) | A outscores B | Tied |",
    "| --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: |",
    ...trainings.map((t, i) =>
      `| ${t.encounter} | ${t.recovery} | ${t.route} | ${t.a} | ${t.b} | ${relative(t, after.summary.trainings[i]!, changes.trainings[i]!)} |`),
    "",
    "| Encounter | House strategy | Route | Restore / Save | Change in ratio (95% CI) | Restore outscores Save | Tied |",
    "| --- | --- | --- | ---: | ---: | ---: | ---: |",
    ...recoveries.map((r, i) => `| ${r.encounter} | ${r.training} | ${r.route} | ${relative(r, after.summary.recoveries[i]!, changes.recoveries[i]!)} |`),
    "",
    "| Recovery | House strategy | Route | A | B | Mean A / mean B | Change in ratio (95% CI) | A outscores B | Tied |",
    "| --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: |",
    ...comparisons.map((c, i) =>
      `| ${c.recovery} | ${c.training} | ${c.route} | ${c.a} | ${c.b} | ${relative(c, after.summary.comparisons[i]!, changes.comparisons[i]!)} |`),
    "",
    "## Maps completed and final Light on matched starts", "",
    "| Encounter | Recovery | House strategy | Route | Mean maps completed, before → after | Mean Light before | Mean Light after | After / before | Higher after | Tied | Mean change (95% CI) |",
    "| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...changes.strategies.map((r, i) => {
      const maps = `${before.summary.strategies[i]!.mapsCompleted.toFixed(2)} → ${after.summary.strategies[i]!.mapsCompleted.toFixed(2)}`;
      return `| ${rules(r)} | ${maps} | ${r.before.toFixed(1)} | ${r.after.toFixed(1)} | ${comparison(r)} |`;
    }),
    "", note,
  ].join("\n");
}
