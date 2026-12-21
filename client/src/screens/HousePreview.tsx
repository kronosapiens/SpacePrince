import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { setTheme } from "@/audio/engine";
import { romanHouse } from "@/components/HouseCoin";
import { PlayerChartLayout } from "@/components/PlayerChartLayout";
import { HOUSE_PREVIEW as copy } from "@/copy/house-preview";
import { HOUSES } from "@/data/houses";
import { pickScenario } from "@/data/narrative-scenarios";
import { houseSign, runChart, seededChart } from "@/game/chart";
import { PLANETS, UNLOCK_THRESHOLDS } from "@/game/data";
import { beginNarrativeEncounter } from "@/game/encounter";
import { rollFortune } from "@/game/fortune";
import { getEffectiveStats } from "@/game/relational";
import { mulberry32 } from "@/game/rng";
import { beginRun } from "@/game/run";
import type { Prince, Run } from "@/game/types";
import { ROUTES } from "@/routes";
import { useActivePlanet } from "@/state/ActivePlanetContext";
import { EncounterNarrativeScreen } from "./EncounterNarrative";
import "@/style/gallery-preview.css";

const prince: Prince = {
  id: "house-preview",
  position: { iso: "2000-01-01T00:00:00Z", lat: 0, lon: 0 },
  chart: seededChart(41889), // Gemini rising with all five dignities.
  numRelationalEncounters: UNLOCK_THRESHOLDS.at(-1)!,
  achievements: 0,
  runs: [],
};

/** Every visit starts independently of the saved Prince. */
function visit(house: number, injured: boolean, light: number) {
  const run = beginRun(49); // The Moon and Mercury are fortunate when lit.
  run.light = light;
  if (injured) {
    for (const p of PLANETS) {
      const health = p === "Moon" ? 12 : p === "Mars" ? 36 : 0;
      run.state[p].tension = getEffectiveStats(prince.chart, p).resolve - health;
    }
  }
  const { scenarioId } = pickScenario(house, houseSign(prince.chart, house), [], mulberry32(run.seed));
  run.encounter = beginNarrativeEncounter({ run, house, scenarioId });
  run.encounter.fortunate = rollFortune(prince.chart, run.state, PLANETS, run.seed);
  return { run, injured, light };
}

export default function HousePreview() {
  const [params, setParams] = useSearchParams();
  const [sample, setSample] = useState(() => {
    const initial = HOUSES.find((h) => h.num === Number(params.get("house")));
    return visit(initial?.num ?? 1, params.has("injured"), 144);
  });
  const { run, injured, light } = sample;
  const { setActive } = useActivePlanet();
  useEffect(() => () => {
    setActive(null);
    setTheme(null);
  }, [setActive]);

  const encounter = run.encounter;
  if (encounter?.kind !== "narrative") return null;
  const { house } = encounter;
  const start = (next: number, hurt = injured) => {
    setParams({ house: String(next), ...(hurt ? { injured: "1" } : {}) }, { replace: true });
    setSample(visit(next, hurt, light));
  };

  return (
    <main className="house-preview">
      <nav className="preview-controls" aria-label={copy.title}>
        <span>
          <Link to={ROUTES.gallery}>{copy.gallery}</Link>
          <select aria-label={copy.startingLight} value={light}
            onChange={(e) => setSample(visit(house, injured, Number(e.target.value)))}>
            {[0, 24, 36, 48, 72, 96, 120, 144].map((amount) => (
              <option key={amount} value={amount}>{copy.light(amount)}</option>
            ))}
          </select>
        </span>
        <div>
          {HOUSES.map(({ num, name }) => (
            <button key={num} type="button" aria-label={name} aria-current={num === house ? "step" : undefined}
              onClick={() => start(num)}>{romanHouse(num)}</button>
          ))}
        </div>
        <span>
          <button type="button" aria-pressed={!injured} onClick={() => start(house, false)}>{copy.healthy}</button>
          <button type="button" aria-pressed={injured} onClick={() => start(house, true)}>{copy.injured}</button>
          <button type="button" onClick={() => start(house)}>{copy.reset}</button>
        </span>
      </nav>
      <PlayerChartLayout className="narrative" chart={runChart(prince.chart, run)} state={run.state} unlockedPlanets={PLANETS} disabled>
        <EncounterNarrativeScreen key={encounter.id} run={run} prince={prince} encounter={encounter} hideGuide
          onCommit={(next: Run) => setSample({ ...sample, run: next })}
          onClearEncounter={() => start(house % HOUSES.length + 1)} />
      </PlayerChartLayout>
    </main>
  );
}
