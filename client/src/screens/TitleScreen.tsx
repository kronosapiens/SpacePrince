import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTES } from "@/routes";
import { usePrince } from "@/state/PrinceStore";
import { useStartRun } from "@/state/store-actions";
import { playUISound, setTheme } from "@/audio/engine";
import { hasLiveRun } from "@/game/run";
import { useActivePlanet } from "@/state/ActivePlanetContext";
import { BeginButton } from "@/components/BeginButton";
import { WordmarkGlow } from "@/components/WordmarkGlow";
import { timings } from "@/svg/timings";
import { CONTINUE, TITLE } from "@/copy/interface";

export function TitleScreen() {
  const navigate = useNavigate();
  const prince = usePrince();
  const startRun = useStartRun();
  const [leaving, setLeaving] = useState(false);
  const { setActive } = useActivePlanet();

  useEffect(() => {
    // Neutral bone glow on Title — clear any planet tint carried in from
    // another screen so the background falls back to the resting neutral.
    setActive(null);
    setTheme("Main");
  }, [setActive]);

  useEffect(() => {
    if (!leaving) return;
    const delay = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : timings().mint.titleFade;
    const timer = window.setTimeout(() => navigate(ROUTES.play), delay);
    return () => window.clearTimeout(timer);
  }, [leaving, navigate]);

  // PlaySurface resumes the current encounter or map, or opens the mint for a new player.
  const resume = prince && hasLiveRun(prince);
  const label = resume ? CONTINUE : TITLE.begin;
  const handleBegin = () => {
    if (leaving) return;
    if (prince && !resume) startRun();
    playUISound(prince && !resume ? "commit" : "select");
    setLeaving(true);
  };

  return (
    <div className={`chart-layout-content title-content anim-surface-in ${leaving ? "is-leaving" : ""}`}>
      <div className="title-head">
        <h1 className="title-wordmark">
          <WordmarkGlow />
          SPACE&nbsp;&nbsp;PRINCE
        </h1>
        <p className="title-tagline">{TITLE.tagline}</p>
      </div>
      <BeginButton onClick={handleBegin} disabled={leaving}>
        {label}
      </BeginButton>
      <p className="title-desktop-note">{TITLE.desktopNote}</p>
    </div>
  );
}
