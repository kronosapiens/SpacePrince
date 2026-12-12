import { playUISound } from "@/audio/engine";
import { playFocusSound, playHoverSound } from "@/audio/interaction";
import { achievementCopy, MARKS } from "@/copy/achievements";
import { ACHIEVEMENTS, achievementBit, type Achievement } from "@/data/achievements";
import { NEUTRAL } from "@/svg/palette";
import { ACHIEVEMENT_SLOTS, ACHIEVEMENT_STYLE as STYLE } from "@/svg/prince-style";

/** Circular placeholders with geometric glyphs. */
function AchievementGlyph({ variant }: { variant: number }) {
  variant %= 5;
  return (
    <g fill="none" stroke={NEUTRAL.bone} strokeWidth={STYLE.stroke} strokeLinecap="round" strokeLinejoin="round" opacity={STYLE.markOpacity}>
      {variant === 0 && <circle r="3" fill={NEUTRAL.bone} stroke="none" />}
      {variant === 1 && <><path d="M0 -10V10" /><circle cy="-10" r="2.5" fill={NEUTRAL.void} /><circle cy="10" r="2.5" fill={NEUTRAL.void} /></>}
      {variant === 2 && <><path d="M-9 5.2 0 -10.4 9 5.2Z" /><circle r="2" fill={NEUTRAL.bone} stroke="none" /></>}
      {variant === 3 && <><path d="M-8 -8 8 8M-8 8 8 -8" /><circle r="4" fill={NEUTRAL.void} /></>}
      {variant === 4 && <><circle r="7" /><path d="M0 -14V-10M0 10V14M-14 0H-10M10 0H14" /></>}
    </g>
  );
}

export function AchievementMark({ index, earned }: { index: number; earned: boolean }) {
  return (
    <>
      <circle
        className="mark-ring"
        r={STYLE.radius}
        pathLength="1"
        stroke={earned ? NEUTRAL.gold : NEUTRAL.mist}
        strokeWidth={STYLE.stroke}
        opacity={earned ? STYLE.outlineOpacity : STYLE.emptyOpacity}
      />
      {earned && <AchievementGlyph variant={index} />}
    </>
  );
}

export function AchievementMarks({ achievements, arriving = 0, onInspect }: {
  achievements: number;
  arriving?: number;
  onInspect?: (achievement: Achievement) => void;
}) {
  return (
    <g fill="none" aria-label={MARKS.title}>
      {ACHIEVEMENTS.map((achievement) => {
        const { id } = achievement;
        const [x, y] = ACHIEVEMENT_SLOTS[id - 1]!;
        const bit = achievementBit(id);
        const earned = !!(achievements & bit);
        const inspect = onInspect && (() => {
          playUISound("select");
          onInspect(achievement);
        });
        return (
          <g key={id} transform={`translate(${x} ${y}) scale(${STYLE.scale})`}
            className={arriving & bit ? "mark-arrive" : undefined}
            role={inspect ? "button" : undefined}
            tabIndex={inspect ? 0 : undefined}
            aria-haspopup={inspect ? "dialog" : undefined}
            aria-label={inspect ? achievementCopy(id, earned).name : undefined}
            onPointerEnter={inspect && playHoverSound}
            onFocus={inspect && playFocusSound}
            onClick={inspect && ((event) => { event.currentTarget.focus(); inspect(); })}
            onKeyDown={inspect && ((event) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              if (!event.repeat) inspect();
            })}>
            {inspect && <circle r={STYLE.hitRadius} fill="transparent" />}
            <AchievementMark index={id - 1} earned={earned} />
          </g>
        );
      })}
    </g>
  );
}
