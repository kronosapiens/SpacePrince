import { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import type { GameLayoutContext } from "./GameLayout";
import { Crossing } from "./Crossing";
import { BeginButton } from "@/components/BeginButton";
import { LightStack } from "@/components/LightStack";
import { MapDiagram } from "@/components/MapDiagram";
import { MapGuide } from "@/components/MapGuide";
import { INSTRUCTION } from "@/copy/instruction";
import { MAP_COPY } from "@/copy/map";
import { Instruction } from "@/components/Instruction";
import { useFirstGuide } from "@/components/useFirstGuide";
import { usePrince, useActiveRun } from "@/state/PrinceStore";
import { playUISound, setTheme } from "@/audio/engine";
import { isOver, MAPS_PER_RUN } from "@/game/run";
import { useEnterNode, useRolloverMap, useStartRun } from "@/state/store-actions";
import { loadDevSettings } from "@/state/settings";
import { useActivePlanet } from "@/state/ActivePlanetContext";
import { useInfoCards } from "@/state/InfoCardContext";
import { unlockedPlanets } from "@/game/unlocks";
import { TERMINAL_NODE_ID } from "@/game/map-gen";
import { HOUSES } from "@/data/houses";
import { chartRuler } from "@/game/chart";
import { nodeRuler } from "@/game/map-content";
import { timings } from "@/svg/timings";
import type { MapState, PlanetName, Run } from "@/game/types";

/** Roman numerals for the current map. */
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII"];

export function MapScreen() {
  const prince = usePrince();
  const run = useActiveRun();
  const enterNode = useEnterNode();
  const rolloverMap = useRolloverMap();
  const startRun = useStartRun();
  const { setActive } = useActivePlanet();
  const { guideOpen, setGuideOpen, cardWaiting, atCrossing } = useOutletContext<GameLayoutContext>();
  const { current: card, enqueueCard } = useInfoCards();
  const [crossing, setCrossing] = useState<Run | "arrive" | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const runOver = !!prince && !!run && isOver(run, prince.chart, prince.numRelationalEncounters);
  const travelling = !runOver && !atCrossing && !cardWaiting;
  const openGuide = useCallback(() => setGuideOpen(true), [setGuideOpen]);
  useFirstGuide("map", travelling, openGuide);

  const settings = loadDevSettings();
  const playerUnlocked = useMemo(
    () => (prince ? unlockedPlanets(prince.numRelationalEncounters, settings.unlockAll) : []),
    [prince, settings.unlockAll],
  );

  const tintPlanet = useMemo<PlanetName | null>(() => {
    if (!run) return null;
    return mapTintPlanet(run.map, playerUnlocked);
  }, [run, playerUnlocked]);

  useEffect(() => {
    setActive(tintPlanet);
  }, [tintPlanet, setActive]);

  // The score: on the map you hear yourself — the Prince's own chart ruler,
  // at the down mix (MUSIC.md: theme by planet, variant by surface).
  const princeRuler = prince ? chartRuler(prince.chart) : null;
  useEffect(() => {
    if (princeRuler) setTheme(princeRuler, "map");
  }, [princeRuler]);

  // Travel waits on the player: a reachable node's card can be pinned and entered.
  const pinnedNodeId = travelling ? pinned : null;
  const pinNode = useCallback((nodeId: string | null) => {
    playUISound(nodeId ? "select" : "dismiss");
    setPinned(nodeId);
  }, []);

  const handleNodeEnter = useCallback(
    (nodeId: string) => {
      if (!run || !prince || !travelling) return;
      // The guide lasts until the screen changes; the map is this surface
      // again on return, so travelling closes it.
      setGuideOpen(false);
      setPinned(null);
      enterNode(nodeId);
      playUISound("commit");
    },
    [run, prince, travelling, enterNode, setGuideOpen],
  );

  // Escape closes an open guide first, and leaves the pin as it stands.
  useEffect(() => {
    if (!pinnedNodeId || guideOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") pinNode(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pinnedNodeId, guideOpen, pinNode]);

  // Marks earned since the last return share one card with any arriving star.
  useEffect(() => {
    if (!atCrossing && run?.pendingAchievements) enqueueCard({ kind: "prince", runId: run.id });
  }, [atCrossing, run?.id, run?.pendingAchievements, enqueueCard]);

  // Continue closes the visit with its chosen trades, including on map VII.
  useEffect(() => {
    if (!crossing || crossing === "arrive") return;
    const delay = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : timings().crossing.close;
    const timer = window.setTimeout(() => {
      const next = rolloverMap(crossing);
      if (next.mapsCompleted === MAPS_PER_RUN) enqueueCard({ kind: "prince", runId: next.id });
      setCrossing("arrive");
    }, delay);
    return () => window.clearTimeout(timer);
  }, [crossing, rolloverMap, enqueueCard]);

  if (!prince || !run) return null;
  if (atCrossing) {
    return <Crossing prince={prince} arrival={run} planets={playerUnlocked}
      closing={!!crossing && crossing !== "arrive"} onContinue={setCrossing} />;
  }

  const mapIndex = Math.min(run.mapsCompleted, MAPS_PER_RUN - 1);
  const beginNew = () => {
    startRun();
    playUISound("commit");
  };
  const motion = crossing === "arrive" ? "anim-crossing-arrive" : "anim-surface-in";

  return (
    <>
      {!runOver && (
        <MapGuide
          open={guideOpen}
          choosing={!cardWaiting}
          pinned={pinnedNodeId}
          map={run.map}
          onOpen={openGuide}
          onClose={() => setGuideOpen(false)}
        />
      )}
      {!guideOpen && travelling && (
        <Instruction text={INSTRUCTION.map.node} />
      )}
      <div className={`map-content ${motion}`} onClick={pinnedNodeId ? () => pinNode(null) : undefined}>
        <div className="map-diagram-wrap">
          <MapDiagram
            map={run.map}
            unlockedPlanets={playerUnlocked}
            pinnedNodeId={pinnedNodeId}
            onSelectNode={travelling ? (nodeId) => pinNode(nodeId === pinnedNodeId ? null : nodeId) : undefined}
            onEnterNode={handleNodeEnter}
          />
        </div>
        <div className="map-index">
          <span className="map-index-v">{ROMAN[mapIndex]}</span>
        </div>
      </div>
      <LightStack className="anim-surface-in" light={run.light}>
        {/* New Run waits until every queued card, the run's star among them, has closed. */}
        {runOver && !card && (
          <BeginButton className="anim-announce-in" onClick={beginNew}>{MAP_COPY.newRun}</BeginButton>
        )}
      </LightStack>
    </>
  );
}

/** Neither the entry nor The Crossing has a ruler, even on older saves. */
function mapTintPlanet(map: MapState, playerUnlocked: PlanetName[]): PlanetName | null {
  if (map.currentNodeId === TERMINAL_NODE_ID) return null;
  const content = map.rolledNodes[map.currentNodeId];
  if (!content) return null;
  if (content.kind === "narrative") return HOUSES[content.house - 1]!.ruler;
  return nodeRuler(content, playerUnlocked);
}
