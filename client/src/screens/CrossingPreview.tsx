import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { setTheme } from "@/audio/engine";
import { PlayerChartLayout } from "@/components/PlayerChartLayout";
import { PrinceCard } from "@/components/PrinceCard";
import { CROSSING_PREVIEW as copy, romanNumeral } from "@/copy/interface";
import { chartRuler, runChart, seededChart } from "@/game/chart";
import { PLANETS, UNLOCK_THRESHOLDS } from "@/game/data";
import { getEffectiveStats } from "@/game/relational";
import { beginRun, MAPS_PER_RUN } from "@/game/run";
import { finishCrossing } from "@/state/store-actions";
import type { Prince, Run } from "@/game/types";
import { ROUTES } from "@/routes";
import { Crossing } from "./Crossing";
import "@/style/gallery-preview.css";

const prince: Prince = {
  id: "crossing-preview",
  position: { iso: "2000-01-01T00:00:00Z", lat: 0, lon: 0 },
  chart: seededChart(413),
  numRelationalEncounters: UNLOCK_THRESHOLDS.at(-1)!,
  achievements: 0,
  runs: [],
};

// The gallery starts each sample independently of the saved Prince.
function sample(map: number): Run {
  const run = beginRun();
  run.mapsCompleted = map - 1;
  run.light = 312;
  run.gains.Moon.affliction = 12;
  run.gains.Venus.luck = 12;
  run.gains.Mars.resolve = 24;
  run.gains.Mars.testimony = 12;
  run.gains.Jupiter.affliction = 12;
  run.gains.Saturn.resolve = 12;
  run.state.Moon.tension = 24;
  run.state.Mercury.tension = 18;
  run.state.Venus.tension = getEffectiveStats(prince.chart, "Venus").resolve;
  run.state.Mars.tension = 56;
  run.state.Saturn.tension = 60;
  return run;
}

export default function CrossingPreview() {
  const [run, setRun] = useState(() => sample(3));
  const chart = runChart(prince.chart, run);
  const finished = run.mapsCompleted === MAPS_PER_RUN;
  const map = run.mapsCompleted + 1;
  useEffect(() => {
    setTheme(chartRuler(prince.chart), "map");
    return () => setTheme(null);
  }, []);

  return (
    <main className="crossing-preview">
      <nav className="preview-controls" aria-label={copy.title}>
        <Link to={ROUTES.gallery}>{copy.gallery}</Link>
        <div>
          {Array.from({ length: MAPS_PER_RUN }, (_, i) => {
            const step = i + 1;
            const numeral = romanNumeral(step);
            return (
              <button key={step} aria-label={copy.visit(numeral)} aria-current={step === map ? "step" : undefined}
                onClick={() => setRun(sample(step))}>{numeral}</button>
            );
          })}
        </div>
      </nav>
      {finished ? (
        <PrinceCard prince={{ ...prince, runs: [run] }} arrivingRunId={run.id} onClose={() => setRun(sample(1))} />
      ) : (
        <PlayerChartLayout className="crossing" chart={chart} state={run.state}
          unlockedPlanets={PLANETS} disabled>
          <Crossing key={`${run.id}-${map}`} prince={prince} arrival={run} planets={PLANETS}
            onContinue={(next) => setRun(finishCrossing(next))} />
        </PlayerChartLayout>
      )}
    </main>
  );
}
