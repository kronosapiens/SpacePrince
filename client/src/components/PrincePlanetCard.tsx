import { useState } from "react";
import { playUISound } from "@/audio/engine";
import { CHART_COPY, PRINCE_COPY } from "@/copy/interface";
import { describeDignity, describeSect, describeSign } from "@/copy/placements";
import { PLANETS, UNLOCK_THRESHOLDS } from "@/game/data";
import type { PlanetName, Prince } from "@/game/types";
import { PLANET_GLYPH } from "@/svg/glyphs";
import { PLANET_PRIMARY } from "@/svg/palette";
import type { PlanetRenderer } from "./TermText";
import { PlanetStudyDescription, PlanetStudyHeading, PlanetStudyTable, ReadingTitle, usePlanetStudy } from "./PlanetStudy";

export function PrincePlanetCard({ prince, planet, renderPlanet }: {
  prince: Prince;
  planet: PlanetName;
  renderPlanet: PlanetRenderer;
}) {
  const [study, setStudy] = useState(false);
  const inspection = usePlanetStudy(prince.chart.planets[planet], study, "natal");
  const { placement, explain } = inspection;
  const { sign, dignity } = placement;
  const threshold = UNLOCK_THRESHOLDS[PLANETS.indexOf(planet)]!;
  const revealed = prince.numRelationalEncounters >= threshold;
  const revealCondition = revealed ? undefined : PRINCE_COPY.revealCondition(threshold);
  const showDignity = revealed && dignity !== "Neutral";
  const sect = revealed && describeSect(placement, prince.chart.isDiurnal);

  function toggleStudy() {
    playUISound(study ? "dismiss" : "select");
    setStudy(!study);
  }

  return (
    <article className={study ? "is-open" : undefined}>
      <ReadingTitle color={PLANET_PRIMARY[planet]} glyph={PLANET_GLYPH[planet]}>
        <PlanetStudyHeading
          {...inspection}
          onToggleStudy={revealed ? toggleStudy : undefined}
          revealCondition={revealCondition}
        />
      </ReadingTitle>
      <div className="eyebrow">
        {explain("sign", sign, CHART_COPY.placement(sign))}
        {showDignity && <> · {explain("dignity", dignity)}</>}
        {sect && <> · {explain("sect", sect.label)}</>}
      </div>
      {revealed && (
        <div className="prince-planet-stats" aria-hidden={!study}>
          <div><PlanetStudyTable {...inspection} /></div>
        </div>
      )}
      <PlanetStudyDescription
        {...inspection}
        renderPlanet={renderPlanet}
        revealCondition={revealCondition}
        details={{
          sign: describeSign(sign),
          ...(showDignity && { dignity: describeDignity(placement, prince.chart) }),
          ...(sect && { sect: sect.description }),
        }}
      />
    </article>
  );
}
