import { achievementCopy, MARKS } from "@/copy/achievements";
import { MARK, type Achievement } from "@/data/achievements";
import { PLANETS } from "@/game/data";
import { STAT_LABEL } from "@/game/relational";
import type { Run } from "@/game/types";
import { AchievementMark } from "./AchievementMarks";
import { InfoCard } from "./InfoCard";
import { romanHouse } from "./HouseCoin";
import { TermText } from "./TermText";

function progressFor(id: Achievement["id"], run?: Run) {
  const progress = run?.achievementProgress;
  if (!progress) return;
  switch (id) {
    case MARK.sevenVoices: return progress.voices.join(", ");
    case MARK.zodiac: return progress.houses.map(romanHouse).join(", ");
    case MARK.musicOfTheSpheres: return progress.rulers.join(", ");
    case MARK.festival: return progress.joys.map(romanHouse).join(", ");
    case MARK.philosophersStone: return PLANETS.flatMap((planet) => {
      const stats = progress.grown[planet];
      return stats?.length ? [`${planet} · ${stats.map((key) => STAT_LABEL[key]).join(", ")}`] : [];
    }).join("\n");
    case MARK.conqueror: return run.mapsCompleted < 4 && progress.conquered ? `${progress.conquered} / 3` : "";
  }
}

export function AchievementCard({ achievement, earned, run, onClose }: {
  achievement: Achievement;
  earned: boolean;
  run?: Run;
  onClose: () => void;
}) {
  const { id, category } = achievement;
  const { name, condition } = achievementCopy(id, earned);
  const progress = progressFor(id, run);
  return (
    <InfoCard ariaLabel={name} className="achievement-modal" onClose={onClose}>
      <article className={earned ? "earned" : undefined}>
        <svg viewBox="-24 -24 48 48" width="56" fill="none" aria-hidden="true">
          <AchievementMark index={id - 1} earned={earned} />
        </svg>
        <div className="eyebrow">{category} · {earned ? MARKS.earned : MARKS.unearned}</div>
        <h2>{name}</h2>
        {condition && <p><TermText text={condition} /></p>}
        {progress && (
          <div className="achievement-progress">
            <div className="eyebrow">{id === MARK.sevenVoices ? MARKS.map : MARKS.run}</div>
            <TermText text={progress} />
          </div>
        )}
      </article>
    </InfoCard>
  );
}
