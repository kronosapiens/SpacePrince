import { useCallback, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { PlayerChartLayout } from "@/components/PlayerChartLayout";
import { PlanetBands } from "@/components/PlanetBands";
import { SettingsMenu } from "@/components/SettingsMenu";
import { HOUSE_PREVIEW } from "@/copy/house-preview";
import { PLANETS } from "@/game/data";
import { seededChart } from "@/game/chart";
import { randomSeed } from "@/game/rng";
import { isAtCrossing } from "@/game/run";
import { unlockedPlanets } from "@/game/unlocks";
import { usePrince, useActiveRun, useRunChart } from "@/state/PrinceStore";
import { useInfoCards, type InfoCardRef } from "@/state/InfoCardContext";
import { loadDevSettings } from "@/state/settings";
import { timings } from "@/svg/timings";
import { DRAFT_HOUSES, ROUTES } from "@/routes";
import { useCasting } from "./useCasting";

export interface GameLayoutContext {
  casting: ReturnType<typeof useCasting>;
  guideOpen: boolean;
  setGuideOpen: (open: boolean) => void;
  cardWaiting: boolean;
  atCrossing: boolean;
}

const RECHART_INTERVAL_MS = 3000;

/** Owns the chart across both routes; activities own the adjacent content. */
export function GameLayout() {
  const { pathname } = useLocation();
  const prince = usePrince();
  const run = useActiveRun();
  const princeChart = useRunChart();
  const isTitle = pathname === ROUTES.title;
  const isCasting = !isTitle && (!prince || !run);
  const isEncounter = !isTitle && !!run?.encounter;
  const atCrossing = !isTitle && !!prince && !!run && isAtCrossing(run, prince.chart, prince.numRelationalEncounters);
  const casting = useCasting(isCasting);
  const isFraming = isCasting && casting.stage === "framing";
  const cycleSample = !prince && (isTitle || isFraming);
  const [sample, setSample] = useState(() => seededChart(randomSeed(), "Sample"));
  const surface = isTitle ? "title" : isCasting ? "mint-screen"
    : atCrossing ? "crossing" : run?.encounter?.kind ?? "map-screen";
  // The guide belongs to the surface it opened on, so leaving that surface
  // closes it — derived, not reset in an effect, which would run after the
  // screen's own effects and close a guide the screen opens on arrival.
  const [guideSurface, setGuideSurface] = useState<string | null>(null);
  const guideOpen = guideSurface === surface;
  const setGuideOpen = useCallback((open: boolean) => setGuideSurface(open ? surface : null), [surface]);
  const reroll = useCallback(() => setSample(seededChart(randomSeed(), "Sample")), []);

  useEffect(() => {
    if (!cycleSample) return;
    const timer = window.setInterval(reroll, RECHART_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [cycleSample, reroll]);

  const chart = isCasting ? casting.chart ?? sample : princeChart ?? sample;
  const unlocked = isFraming ? PLANETS : isCasting ? casting.revealedPlanets
    : prince ? unlockedPlanets(prince.numRelationalEncounters, loadDevSettings().unlockAll) : PLANETS;
  const isMap = surface === "map-screen";
  // Let the player see the map for a moment before each queued card opens.
  const { current: card } = useInfoCards();
  const [cardDue, setCardDue] = useState<InfoCardRef | null>(null);
  useEffect(() => {
    if (!isMap || !card) {
      setCardDue(null);
      return;
    }
    const timer = window.setTimeout(() => setCardDue(card), timings().arrival.card);
    return () => window.clearTimeout(timer);
  }, [isMap, card]);
  const cardWaiting = isMap && !!card && cardDue !== card;
  const context: GameLayoutContext = { casting, guideOpen, setGuideOpen, cardWaiting, atCrossing };

  return (
    <>
      <PlayerChartLayout
        className={surface}
        dim={isMap && !card ? "chart" : undefined}
        chart={chart}
        state={run?.state}
        unlockedPlanets={unlocked}
        mode={isCasting ? "passive" : prince ? "inspect" : "preview"}
        invite={isTitle}
        disabled={isEncounter || atCrossing}
        activePlanet={isCasting ? casting.currentRevealing : null}
        hideResolveArc={isTitle || isCasting}
        onReroll={isTitle && !prince ? reroll : undefined}
      >
        {isCasting && <PlanetBands on={casting.bandsOn} current={casting.bandsCurrent} />}
        <Outlet context={context} />
      </PlayerChartLayout>
      <SettingsMenu key={pathname} />
      {DRAFT_HOUSES && <a className="dev-draft-exit" href={ROUTES.title}>{HOUSE_PREVIEW.exitDraft}</a>}
    </>
  );
}
