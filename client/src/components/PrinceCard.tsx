import { useEffect, useRef, useState } from "react";
import { AchievementCard } from "./AchievementCard";
import { achievementBit, type Achievement } from "@/data/achievements";
import { InfoCard } from "./InfoCard";
import { PrinceArtwork } from "./PrinceArtwork";
import { MARKS } from "@/copy/achievements";
import { PRINCE_COPY } from "@/copy/interface";
import { playStar, playUISound } from "@/audio/engine";
import { playFocusSound, playHoverSound } from "@/audio/interaction";
import { isOver } from "@/game/run";
import type { Prince } from "@/game/types";
import { usePrinceDispatch } from "@/state/PrinceStore";
import { downloadPrince, type PrinceFormat } from "@/svg/download-prince";
import { timings } from "@/svg/timings";

/** Inspect Prince, or the same artifact with new marks and the run's star on arrival. */
export function PrinceCard({ prince, arrivingRunId, onClose }: {
  prince: Prince;
  arrivingRunId?: string;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<Achievement | null>(null);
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
          onInspectMark={setSelected} />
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
      {selected && <AchievementCard achievement={selected} earned={!!(prince.achievements & achievementBit(selected.id))}
        run={ended ? undefined : run} onClose={() => setSelected(null)} />}
    </>
  );
}
