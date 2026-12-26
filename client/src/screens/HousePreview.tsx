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
import { beginRun, enterDraftHouse } from "@/game/run";
import type { Prince, Run } from "@/game/types";
import { ROUTES } from "@/routes";
import { useActivePlanet } from "@/state/ActivePlanetContext";
import { EncounterNarrativeScreen } from "./EncounterNarrative";
import "@/style/gallery-preview.css";

const livePrince: Prince = {
  id: "house-preview",
  position: { iso: "2000-01-01T00:00:00Z", lat: 0, lon: 0 },
  chart: seededChart(41889), // Gemini rising with all five dignities.
  numRelationalEncounters: UNLOCK_THRESHOLDS.at(-1)!,
  achievements: 0,
  runs: [],
};

// In house order, each chart places the draft's example sign in that house.
const draftCharts = [78, 32, 474, 26, 368, 82, 230, 111, 380, 20, 86, 95];
const lightAmounts = [0, 24, 36, 48, 72, 96, 120, 144];

/** Every visit starts independently of the saved Prince. */
function visit(house: number, injured: boolean, light: number, draftSeed?: number) {
  const draft = draftSeed !== undefined;
  const prince = draft ? { ...livePrince, chart: seededChart(draftCharts[house - 1]!) } : livePrince;
  const run = beginRun(draftSeed ?? 49); // In live previews the Moon and Mercury are fortunate when lit.
  run.light = light;
  if (injured) {
    if (draft) run.gains.Moon.resolve = 12;
    const chart = runChart(prince.chart, run);
    for (const p of PLANETS) run.state[p].tension = getEffectiveStats(chart, p).resolve;
    run.state.Moon.tension -= 12;
    // Keep Mars at full Health for VI's Joy and leave the Moon alone in XII.
    if (!draft) run.state.Mars.tension -= 36;
    else if (house !== 12) run.state.Mars.tension = 0;
  }
  if (draft) return { run: enterDraftHouse(run, house), prince, draft, injured, light };
  const { scenarioId } = pickScenario(house, houseSign(prince.chart, house), [], mulberry32(run.seed));
  run.encounter = beginNarrativeEncounter({ run, house, scenarioId });
  run.encounter.fortunate = rollFortune(prince.chart, run.state, PLANETS, run.seed);
  return { run, prince, draft, injured, light };
}

export default function HousePreview() {
  const [params, setParams] = useSearchParams();
  const [sample, setSample] = useState(() => {
    const initial = HOUSES.find((h) => h.num === Number(params.get("house")));
    const seed = params.has("draft") ? Number(params.get("seed") ?? 34) >>> 0 : undefined;
    const light = seed === undefined ? 144 : lightAmounts.find((n) => String(n) === params.get("light"));
    return visit(initial?.num ?? 1, params.has("injured"), light ?? 144, seed);
  });
  const { run, prince, draft, injured, light } = sample;
  const { setActive } = useActivePlanet();
  useEffect(() => () => {
    setActive(null);
    setTheme(null);
  }, [setActive]);

  const encounter = run.encounter;
  if (encounter?.kind !== "narrative") return null;
  const { house } = encounter;
  const start = ({ house = encounter.house, injured = sample.injured, light = sample.light, seed = run.seed } = {}) => {
    setParams({
      house: String(house),
      ...(injured ? { injured: "1" } : {}),
      ...(draft ? { draft: "1", seed: String(seed), light: String(light) } : {}),
    }, { replace: true });
    setSample(visit(house, injured, light, draft ? seed : undefined));
  };

  return (
    <main className="house-preview">
      <nav className="preview-controls" aria-label={copy.title}>
        <span>
          <Link to={ROUTES.gallery}>{copy.gallery}</Link>
          <select aria-label={copy.startingLight} value={light}
            onChange={(e) => start({ light: Number(e.target.value) })}>
            {lightAmounts.map((amount) => (
              <option key={amount} value={amount}>{copy.light(amount)}</option>
            ))}
          </select>
          {draft && copy.draftSeed(run.seed)}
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
          {draft && <button type="button" onClick={() => start({ seed: run.seed + 1 })}>{copy.redraw}</button>}
          <button type="button" onClick={() => start()}>{copy.reset}</button>
        </span>
      </nav>
      <PlayerChartLayout className="narrative" chart={runChart(prince.chart, run)} state={run.state} unlockedPlanets={PLANETS} disabled>
        <EncounterNarrativeScreen key={encounter.id} run={run} prince={prince} encounter={encounter} hideGuide draft={draft}
          onCommit={(next: Run) => setSample({ ...sample, run: next })}
          onClearEncounter={() => start({ house: house % HOUSES.length + 1 })} />
      </PlayerChartLayout>
    </main>
  );
}
