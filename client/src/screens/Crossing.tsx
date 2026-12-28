import { useState } from "react";
import { playUISound } from "@/audio/engine";
import { playFocusSound, playHoverSound } from "@/audio/interaction";
import { BeginButton } from "@/components/BeginButton";
import type { ProjectionChips } from "@/components/Chart";
import { LightStack } from "@/components/LightStack";
import { usePlayerChart } from "@/components/PlayerChartLayout";
import { Amount } from "@/components/TermText";
import { CROSSING as copy, CONTINUE } from "@/copy/interface";
import { runChart } from "@/game/chart";
import {
  previewCrossing, restorePrice, RELINQUISH_PRICE, RELINQUISH_STEP, RESTORE_HEALTH,
  type CrossingVisit,
} from "@/game/crossing";
import { getEffectiveStats } from "@/game/relational";
import { MAPS_PER_RUN } from "@/game/run";
import type { PlanetName, Prince, Run } from "@/game/types";
import { LIGHT_COLOR, VALENCE_COLOR } from "@/svg/palette";
import "@/style/crossing.css";

interface CrossingProps {
  prince: Prince;
  arrival: Run;
  planets: PlanetName[];
  closing?: boolean;
  onContinue: (run: Run) => void;
}

const RELEASE_ORDER = ["affliction", "testimony", "resolve", "luck"] as const;

export function Crossing({ prince, arrival, planets, closing = false, onContinue }: CrossingProps) {
  const [visit, setVisit] = useState<CrossingVisit>({ run: arrival, relinquished: [] });
  const { run } = visit;
  const final = run.mapsCompleted === MAPS_PER_RUN - 1;
  const chart = runChart(prince.chart, run);
  const [selected, select] = useState<PlanetName | null>("Moon");
  const [study, setStudy] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [pulse, setPulse] = useState<{ epoch: number; color: string } | null>(null);
  const release = final ? previewCrossing(prince, visit, { kind: "release" }, planets) : null;
  const restore = !final && selected ? previewCrossing(prince, visit, { kind: "restore", target: selected }, planets) : null;
  const restored = restore && selected ? run.state[selected].tension - restore.run.state[selected].tension : RESTORE_HEALTH;

  const rows = final ? [{
    key: "release", label: copy.releaseAll, next: release,
    amount: (release?.run.light ?? run.light) - arrival.light,
  }] : [
    {
      key: `restore-${selected}`, amount: -restorePrice(run.mapsCompleted),
      label: <Amount unit="health" value={restored} />, next: restore,
    },
    ...RELEASE_ORDER.map((stat) => ({
      key: `${selected}-${stat}`, amount: RELINQUISH_PRICE,
      label: <Amount unit={stat} value={-RELINQUISH_STEP} />,
      next: selected && previewCrossing(prince, visit, { kind: "relinquish", planet: selected, stat }, planets),
    })),
  ];
  const preview = !closing && rows.find(({ key }) => key === (hover ?? focus))?.next;
  const projection: ProjectionChips = { deltas: {} };
  if (preview) {
    const after = runChart(prince.chart, preview.run);
    for (const p of planets) {
      const tension = preview.run.state[p].tension;
      const delta = run.state[p].tension - tension;
      const resolve = getEffectiveStats(after, p).resolve;
      const reduced = resolve < getEffectiveStats(chart, p).resolve;
      if (delta || reduced) {
        projection.deltas[p] = { delta, polarity: reduced ? "Affliction" : "Testimony", resolve: { resolve, tension } };
      }
    }
  }
  function clearPreview() {
    setHover(null);
    setFocus(null);
  }
  function choose(planet: PlanetName | null) {
    if (closing) return;
    const next = planet === selected ? null : planet;
    playUISound(next ? "select" : "dismiss");
    select(next);
    if (!next) setStudy(false);
    clearPreview();
  }
  function trade(next: CrossingVisit) {
    playUISound("commit");
    setPulse({ epoch: (pulse?.epoch ?? 0) + 1, color: next.run.light > run.light ? LIGHT_COLOR : VALENCE_COLOR.Testimony });
    clearPreview();
    setVisit(next);
  }
  function reset() {
    playUISound("select");
    setPulse(null);
    clearPreview();
    setVisit({ run: arrival, relinquished: [] });
  }
  usePlayerChart({
    onBackgroundClick: selected ? () => choose(null) : undefined,
    props: {
      chart, state: run.state, side: "self", unlockedPlanets: planets,
      selectedPlanet: selected, statsPanelPlanet: selected,
      statsPanelStudy: study, onToggleStudy: () => setStudy(!study),
      interactionPlanets: new Set(planets), onPlanetClick: choose, projection,
    },
  });

  return (
    <>
      <section className={`narrative-column crossing-content ${closing ? "anim-crossing-close" : "anim-surface-in"}`}>
        <header className="crossing-heading">
          <svg viewBox="-216 -44 432 88" aria-hidden="true">
            <g fill="none" stroke="currentColor" strokeWidth=".8" opacity=".55">
              <circle r="35" />
              <circle r="31" />
              <path d="M-166 0H-35 M35 0H166" />
            </g>
            {[-1, 1].map((side) => (
              <g key={side} transform={`scale(${side} 1)`} fill="currentColor">
                <circle cx="54" r="3" />
                <circle cx="69" r="1.5" />
                <circle cx="170" r="1.8" />
              </g>
            ))}
            {/* The Lot of Spirit. */}
            <g fill="none" stroke="currentColor" strokeWidth="2.5">
              <circle r="17" />
              <path d="M0 -25V25" />
            </g>
          </svg>
          <h1>{copy.title}</h1>
          {!final && <p className="crossing-note">{copy.instruction}</p>}
        </header>
        <div className="narrative-options" onClick={(e) => e.stopPropagation()}>
          {rows.map(({ key, next, label, amount }) => (
            <button type="button" key={key} className="option" disabled={closing || !next}
              onPointerEnter={(e) => { playHoverSound(e); setHover(key); }} onPointerLeave={() => setHover(null)}
              onFocus={(e) => { playFocusSound(e); setHover(null); setFocus(key); }} onBlur={() => setFocus(null)}
              onClick={() => next && trade(next)}>
              <span className="option-text">{label}</span>
              <Amount unit="light" value={amount} />
            </button>
          ))}
        </div>
        <button type="button" className="crossing-reset invite-text" disabled={closing || run === arrival}
          onPointerEnter={playHoverSound} onFocus={playFocusSound} onClick={(e) => { e.stopPropagation(); reset(); }}>
          {copy.resetAll}
        </button>
      </section>
      <LightStack className="anim-surface-in" light={run.light} pulse={pulse}>
        <BeginButton className={closing ? "anim-crossing-close" : ""} disabled={closing || !!release}
          onClick={(e) => { e.stopPropagation(); playUISound("commit"); onContinue(run); }}>
          {CONTINUE}
        </BeginButton>
      </LightStack>
    </>
  );
}
