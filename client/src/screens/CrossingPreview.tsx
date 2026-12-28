import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { playStar, setTheme } from "@/audio/engine";
import { BeginButton } from "@/components/BeginButton";
import { romanHouse } from "@/components/HouseCoin";
import { PlayerChartLayout } from "@/components/PlayerChartLayout";
import { PrinceArtwork } from "@/components/PrinceArtwork";
import { CROSSING, CROSSING_PREVIEW as copy } from "@/copy/interface";
import { chartRuler, runChart, seededChart } from "@/game/chart";
import { PLANETS, UNLOCK_THRESHOLDS } from "@/game/data";
import { getEffectiveStats } from "@/game/relational";
import { beginRun, MAPS_PER_RUN, rolloverMap } from "@/game/run";
import type { Prince, Run } from "@/game/types";
import { ROUTES } from "@/routes";
import { LIGHT_COLOR } from "@/svg/palette";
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
  const cross = (next: Run) => {
    if (map === MAPS_PER_RUN) playStar();
    setRun(rolloverMap(next));
  };

  return (
    <main className="crossing-preview">
      <nav className="preview-controls" aria-label={copy.title}>
        <Link to={ROUTES.gallery}>{copy.gallery}</Link>
        <div>
          {Array.from({ length: MAPS_PER_RUN }, (_, i) => {
            const step = i + 1;
            const numeral = romanHouse(step);
            return (
              <button key={step} aria-label={copy.visit(numeral)} aria-current={step === map ? "step" : undefined}
                onClick={() => setRun(sample(step))}>{numeral}</button>
            );
          })}
        </div>
      </nav>
      {finished ? (
        <div className="crossing-finish anim-surface-in">
          <PrinceArtwork prince={{ ...prince, runs: [run] }} arrivingRunId={run.id} />
          <span className="eyebrow" style={{ color: LIGHT_COLOR }}>{CROSSING.light(run.light)}</span>
          <BeginButton onClick={() => setRun(sample(1))}>{copy.again}</BeginButton>
        </div>
      ) : (
        <PlayerChartLayout className="crossing" chart={chart} state={run.state}
          unlockedPlanets={PLANETS} disabled>
          <Crossing key={`${run.id}-${map}`} prince={prince} arrival={run} planets={PLANETS} onContinue={cross} />
        </PlayerChartLayout>
      )}
    </main>
  );
}
