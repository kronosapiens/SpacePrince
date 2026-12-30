import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { AchievementCard } from "./AchievementCard";
import { achievementBit } from "@/data/achievements";
import { InfoCard } from "./InfoCard";
import { PrinceArtwork, type PrinceSelection } from "./PrinceArtwork";
import { PrincePlanetCard } from "./PrincePlanetCard";
import { PrinceSignCard } from "./PrinceSignCard";
import { JourneyStar } from "./RunStars";
import { planetName, TermText } from "./TermText";
import { achievementCopy, MARKS } from "@/copy/achievements";
import { PRINCE_COPY, UNIT_LABEL } from "@/copy/interface";
import { withArticle } from "@/copy/placements";
import { playStar, playUISound } from "@/audio/engine";
import { playFocusSound, playHoverSound } from "@/audio/interaction";
import { isOver, MAPS_PER_RUN } from "@/game/run";
import type { PlanetName, Prince } from "@/game/types";
import { usePrinceDispatch } from "@/state/PrinceStore";
import { downloadPrince, type PrinceFormat } from "@/svg/download-prince";
import { timings } from "@/svg/timings";

/** Inspect Chart, or the same artifact with new marks and the run's star on arrival. */
export function PrinceCard({ prince, arrivingRunId, onClose }: {
  prince: Prince;
  arrivingRunId?: string;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<PrinceSelection | null>(null);
  const artwork = useRef<SVGSVGElement>(null);
  const [failed, setFailed] = useState<PrinceFormat | null>(null);
  const dispatch = usePrinceDispatch();
  const run = prince.runs.at(-1);
  const stale = !!arrivingRunId && arrivingRunId !== run?.id;
  const ended = !!run && isOver(run, prince.chart, prince.numRelationalEncounters);
  const star = !!arrivingRunId && ended;
  const marks = arrivingRunId ? run?.pendingAchievements : undefined;

  useEffect(() => {
    if (stale) {
      onClose();
      return;
    }
    if (!star) return;
    const delay = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : timings().runEnd.starDelay;
    const timer = window.setTimeout(playStar, delay);
    return () => window.clearTimeout(timer);
  }, [stale, star, onClose]);

  if (stale) return null;
  function close() {
    if (marks) dispatch({ kind: "dismissAchievements" });
    onClose();
  }

  function inspect(selection: PrinceSelection) {
    playUISound("select");
    if (selected && document.startViewTransition && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      document.startViewTransition(() => flushSync(() => setSelected(selection)));
    } else {
      setSelected(selection);
    }
  }

  function dismiss() {
    setSelected(null);
  }

  function renderPlanet(planet: PlanetName) {
    if (selected && "planet" in selected && selected.planet === planet) return planetName(planet);
    return (
      <button type="button" className="prince-planet-link" onClick={() => inspect({ planet })}
        onPointerEnter={playHoverSound} onFocus={playFocusSound}>
        {planetName(planet)}
      </button>
    );
  }

  // Keep the same dialog open so closing it returns focus to the original chart mark.
  function renderInspection(selection: PrinceSelection) {
    if ("planet" in selection) {
      return (
        <InfoCard ariaLabel={selection.planet} className="prince-planet-modal prince-reading" onClose={dismiss}>
          <PrincePlanetCard key={selection.planet} prince={prince} planet={selection.planet} renderPlanet={renderPlanet} />
        </InfoCard>
      );
    }
    if ("sign" in selection) {
      return (
        <InfoCard ariaLabel={selection.sign} className="prince-sign-modal prince-reading" onClose={dismiss}>
          <PrinceSignCard prince={prince} sign={selection.sign} renderPlanet={renderPlanet} />
        </InfoCard>
      );
    }
    if ("runIndex" in selection) {
      const { light, completedAt, mapsCompleted, map } = prince.runs[selection.runIndex]!;
      const last = map.rolledNodes[map.currentNodeId];
      const ruler = last?.kind === "relational" && last.ruler ? withArticle(last.ruler) : undefined;
      const title = PRINCE_COPY.runTitle(selection.runIndex + 1);
      const date = completedAt === undefined ? null : new Date(completedAt * 1000);
      return (
        <InfoCard ariaLabel={title} className="prince-star-modal prince-reading" onClose={dismiss}>
          <article>
            <JourneyStar light={light} />
            <h2 className="ps-title">{title}</h2>
            {date && <time dateTime={date.toISOString()}>{date.toLocaleDateString("en-US", { dateStyle: "long" })}</time>}
            <div className="light-readout">
              <span className="eyebrow"><TermText text={UNIT_LABEL.light} /></span>{" "}
              <span className="light-readout-v">{light.toLocaleString("en-US")}</span>
            </div>
            <p className="ps-description">
              {mapsCompleted >= MAPS_PER_RUN ? PRINCE_COPY.completed : (
                <TermText text={PRINCE_COPY.wentDark(mapsCompleted + 1, ruler)} renderPlanet={renderPlanet} />
              )}
            </p>
          </article>
        </InfoCard>
      );
    }
    const { achievement } = selection;
    const earned = !!(prince.achievements & achievementBit(achievement.id));
    const copy = achievementCopy(achievement.id, earned);
    return (
      <InfoCard ariaLabel={copy.name} className="achievement-modal" onClose={dismiss}>
        <AchievementCard achievement={achievement} earned={earned} {...copy}
          run={ended ? undefined : run} renderPlanet={renderPlanet} />
      </InfoCard>
    );
  }

  function download(format: PrinceFormat) {
    if (!artwork.current) return;
    playUISound("select");
    setFailed(null);
    downloadPrince(artwork.current, format).catch(() => setFailed(format));
  }

  return (
    <>
      <InfoCard ariaLabel={MARKS.prince} className="prince-modal" onClose={close} covered={!!selected}>
        <PrinceArtwork svgRef={artwork} prince={prince} arrivingMarks={marks} arrivingRunId={star ? arrivingRunId : undefined}
          onInspect={inspect} />
        <div className="prince-downloads">
          {PRINCE_COPY.formats.map((format) => {
            const label = PRINCE_COPY.downloadLabel(format, failed === format);
            return (
              <button key={format} type="button" className="prince-download" title={label} aria-label={label}
                onClick={() => download(format)} onPointerEnter={playHoverSound} onFocus={playFocusSound}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3V15 M7 10L12 15L17 10 M4 15V20H20V15" />
                </svg>
                {failed === format ? PRINCE_COPY.retry(format) : format}
              </button>
            );
          })}
        </div>
      </InfoCard>
      {selected && renderInspection(selected)}
    </>
  );
}
