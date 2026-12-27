import { useEffect } from "react";
import { InfoCard } from "./InfoCard";
import { KandinskyComposition } from "./KandinskyComposition";
import { BeginButton } from "./BeginButton";
import { CONTINUE, ENCOUNTER_COPY } from "@/copy/interface";
import type { ChorusPassage } from "@/data/chorus";
import { useActivePlanet } from "@/state/ActivePlanetContext";
import { playUISound, setTheme } from "@/audio/engine";
import type { EncounterState, PlanetName } from "@/game/types";

interface ChorusCardProps {
  planet: PlanetName;
  passage: ChorusPassage;
  kind: EncounterState["kind"];
  onContinue: () => void;
}

export function ChorusCard({ planet, passage, kind, onContinue }: ChorusCardProps) {
  const { setActive } = useActivePlanet();
  useEffect(() => {
    setActive(planet);
    setTheme(planet, kind);
  }, [planet, kind, setActive]);

  return (
    <InfoCard className="chorus-modal" ariaLabel={ENCOUNTER_COPY.chorus(planet)} onClose={onContinue} restoreFocus={false}>
      <div className="chorus-content">
        <div className="chorus-figure" aria-hidden="true"><KandinskyComposition planet={planet} size={240} /></div>
        <blockquote className="chorus-passage">{passage.text}</blockquote>
        <p className="chorus-author">{passage.author}</p>
      </div>
      <BeginButton className="chorus-continue" onClick={() => { playUISound("dismiss"); onContinue(); }}>
        {CONTINUE}
      </BeginButton>
    </InfoCard>
  );
}
