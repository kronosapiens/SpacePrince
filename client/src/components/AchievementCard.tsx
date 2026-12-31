import { MARKS } from "@/copy/achievements";
import type { Achievement } from "@/data/achievements";
import { AchievementMark } from "./AchievementMarks";
import { TermText, type PlanetRenderer } from "./TermText";

export function AchievementCard({ achievement, earned, name, condition, renderPlanet }: {
  achievement: Achievement;
  earned: boolean;
  name: string;
  condition: string;
  renderPlanet: PlanetRenderer;
}) {
  const { id, category } = achievement;
  return (
    <article className={earned ? "earned" : undefined}>
      <AchievementMark id={id} earned={earned} standalone />
      <div className="eyebrow">{category} · {earned ? MARKS.earned : MARKS.unearned}</div>
      <h2>{name}</h2>
      <p><TermText text={condition} renderPlanet={renderPlanet} /></p>
    </article>
  );
}
