import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { setTheme } from "@/audio/engine";
import { romanHouse } from "@/components/HouseCoin";
import { PlayerChartLayout } from "@/components/PlayerChartLayout";
import { HOUSE_PREVIEW as copy } from "@/copy/house-preview";
import { HOUSES } from "@/data/houses";
import { houseSign, runChart, seededChart } from "@/game/chart";
import { PLANETS, SIGNS, UNLOCK_THRESHOLDS } from "@/game/data";
import { getEffectiveStats } from "@/game/relational";
import { beginRun, enterHouse } from "@/game/run";
import type { Prince, Run, SignName } from "@/game/types";
import { ROUTES } from "@/routes";
import { useActivePlanet } from "@/state/ActivePlanetContext";
import { EncounterNarrativeScreen } from "./EncounterNarrative";
import "@/style/gallery-preview.css";

// One real chart per rising sign, Aries through Pisces.
const charts = [474, 78, 5, 6, 95, 86, 29, 8, 2, 19, 82, 37].map((seed) => seededChart(seed));
const lightAmounts = [0, 24, 36, 48, 72, 96, 120, 144];

/** Every visit starts independently of the saved Prince. */
function visit(house: number, injured: boolean, light: number, seed: number, sign: string | null) {
  const prince: Prince = {
    id: "house-preview",
    position: { iso: "2000-01-01T00:00:00Z", lat: 0, lon: 0 },
    chart: charts.find((chart) => houseSign(chart, house) === sign) ?? charts[0]!,
    numRelationalEncounters: UNLOCK_THRESHOLDS.at(-1)!,
    achievements: 0,
    runs: [],
  };
  const run = beginRun(seed);
  run.light = light;
  if (injured) {
    run.gains.Moon.resolve = 12;
    const chart = runChart(prince.chart, run);
    for (const p of PLANETS) run.state[p].tension = getEffectiveStats(chart, p).resolve;
    run.state.Moon.tension -= 12;
    // Keep Mars at full Health for VI's Joy and leave the Moon alone in XII.
    if (house !== 12) run.state.Mars.tension = 0;
  }
  return { run: enterHouse(run, prince.chart, house), prince, injured, light };
}

export default function HousePreview() {
  const [params, setParams] = useSearchParams();
  const [sample, setSample] = useState(() => {
    const initial = HOUSES.find((h) => h.num === Number(params.get("house")));
    const seed = Number(params.get("seed") ?? 34) >>> 0;
    const light = lightAmounts.find((n) => String(n) === params.get("light"));
    return visit(initial?.num ?? 1, params.has("injured"), light ?? 144, seed, params.get("sign"));
  });
  const { run, prince, injured, light } = sample;
  const { setActive } = useActivePlanet();
  useEffect(() => () => {
    setActive(null);
    setTheme(null);
  }, [setActive]);

  const encounter = run.encounter;
  if (encounter?.kind !== "narrative") return null;
  const { house } = encounter;
  const currentSign = houseSign(prince.chart, house);
  const start = ({
    house = encounter.house, injured = sample.injured, light = sample.light, seed = run.seed, sign = currentSign,
  } = {}) => {
    setParams({
      house: String(house),
      ...(injured ? { injured: "1" } : {}),
      sign, seed: String(seed), light: String(light),
    }, { replace: true });
    setSample(visit(house, injured, light, seed, sign));
  };

  return (
    <main className="house-preview">
      <nav className="preview-controls" aria-label={copy.title}>
        <span>
          <Link to={ROUTES.gallery}>{copy.gallery}</Link>
          <select aria-label={copy.sign} value={currentSign}
            onChange={(e) => start({ sign: e.target.value as SignName })}>
            {SIGNS.map((sign) => <option key={sign}>{sign}</option>)}
          </select>
          <select aria-label={copy.startingLight} value={light}
            onChange={(e) => start({ light: Number(e.target.value) })}>
            {lightAmounts.map((amount) => (
              <option key={amount} value={amount}>{copy.light(amount)}</option>
            ))}
          </select>
          {copy.seed(run.seed)}
        </span>
        <div>
          {HOUSES.map(({ num, name }) => (
            <button key={num} type="button" aria-label={name} aria-current={num === house ? "step" : undefined}
              onClick={() => start({ house: num })}>{romanHouse(num)}</button>
          ))}
        </div>
        <span>
          <button type="button" aria-pressed={!injured} onClick={() => start({ injured: false })}>{copy.healthy}</button>
          <button type="button" aria-pressed={injured} onClick={() => start({ injured: true })}>{copy.injured}</button>
          <button type="button" onClick={() => start({ seed: run.seed + 1 })}>{copy.redraw}</button>
          <button type="button" onClick={() => start()}>{copy.reset}</button>
        </span>
      </nav>
      <PlayerChartLayout className="narrative" chart={runChart(prince.chart, run)} state={run.state} unlockedPlanets={PLANETS} disabled>
        <EncounterNarrativeScreen key={`${encounter.id}_${currentSign}`} run={run} prince={prince} encounter={encounter} hideGuide
          onCommit={(next: Run) => setSample({ ...sample, run: next })}
          onClearEncounter={() => start({ house: house % HOUSES.length + 1 })} />
      </PlayerChartLayout>
    </main>
  );
}
