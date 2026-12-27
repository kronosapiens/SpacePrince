import { useEffect, useState } from "react";
import { AchievementCard } from "./AchievementCard";
import { achievementBit, type Achievement } from "@/data/achievements";
import { InfoCard } from "./InfoCard";
import { PrinceArtwork } from "./PrinceArtwork";
import { MARKS } from "@/copy/achievements";
import { MAP_COPY } from "@/copy/interface";
import { playStar } from "@/audio/engine";
import { isOver } from "@/game/run";
import type { Prince } from "@/game/types";
import { usePrinceDispatch } from "@/state/PrinceStore";
import { timings } from "@/svg/timings";

/** Inspect Prince, or the same artifact with new marks and the run's star on arrival. */
export function PrinceCard({ prince, arrivingRunId, onClose }: {
  prince: Prince;
  arrivingRunId?: string;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<Achievement | null>(null);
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

  return (
    <>
      <InfoCard ariaLabel={MARKS.prince} className="prince-modal" onClose={close} covered={!!selected}>
        <PrinceArtwork prince={prince} arrivingMarks={marks} arrivingRunId={star ? arrivingRunId : undefined}
          onInspectMark={setSelected} />
        {star && (
          <div className="prince-light">
            <span className="eyebrow">{MAP_COPY.light}</span>
            <span className="prince-light-v">{Math.round(run.light)}</span>
          </div>
        )}
      </InfoCard>
      {selected && <AchievementCard achievement={selected} earned={!!(prince.achievements & achievementBit(selected.id))}
        run={ended ? undefined : run} onClose={() => setSelected(null)} />}
    </>
  );
}
