import { useState } from "react";
import { playUISound } from "@/audio/engine";
import { playFocusSound, playHoverSound } from "@/audio/interaction";
import { CHART_COPY, HOUSE_NAMES } from "@/copy/interface";
import { describeHouse, describeSign } from "@/copy/placements";
import { houseForSign } from "@/game/chart";
import { RULERSHIP } from "@/game/data";
import type { Prince, SignName } from "@/game/types";
import { SIGN_GLYPH } from "@/svg/glyphs";
import { PLANET_PRIMARY } from "@/svg/palette";
import { ExplainButton, ReadingTitle } from "./PlanetStudy";
import { TermText, type PlanetRenderer } from "./TermText";

export function PrinceSignCard({ prince, sign, renderPlanet }: {
  prince: Prince;
  sign: SignName;
  renderPlanet: PlanetRenderer;
}) {
  const [showHouse, setShowHouse] = useState(false);
  const color = PLANET_PRIMARY[RULERSHIP[sign]];
  const house = houseForSign(prince.chart, sign);

  function selectHouse(selected: boolean) {
    playUISound(selected ? "select" : "dismiss");
    setShowHouse(selected);
  }

  return (
    <article>
      <ReadingTitle color={color} glyph={SIGN_GLYPH[sign]}>
        {showHouse ? (
          <button
            type="button"
            className="ps-study-toggle"
            style={{ color }}
            aria-description={CHART_COPY.showSignDescription}
            onPointerEnter={playHoverSound}
            onFocus={playFocusSound}
            onClick={() => selectHouse(false)}
          >
            {sign}
          </button>
        ) : sign}
      </ReadingTitle>
      <div className="eyebrow">
        <ExplainButton label={HOUSE_NAMES[house.num - 1]!} active={showHouse} onClick={() => selectHouse(true)} />
      </div>
      <div className="ps-description">
        <div className="ps-gloss" aria-hidden={showHouse}>
          <TermText text={describeSign(sign, prince.chart)} renderPlanet={showHouse ? undefined : renderPlanet} />
        </div>
        <div className="ps-blurb" aria-hidden={!showHouse}>
          <TermText text={describeHouse(house)} renderPlanet={showHouse ? renderPlanet : undefined} />
        </div>
      </div>
    </article>
  );
}
