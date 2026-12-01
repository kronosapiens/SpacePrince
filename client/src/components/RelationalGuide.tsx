import { Fragment, useMemo, type ReactNode } from "react";
import { ACTION_NAME } from "@/copy/encounter";
import { GUIDE_COPY } from "@/copy/guide";
import { INSTRUCTION } from "@/copy/instruction";
import type { PlanetName, Polarity } from "@/game/types";
import { planetName, TermText } from "@/components/TermText";
import {
  aspectAnchor,
  cardShape,
  chartGlyphs,
  chartShape,
  CORONA_REACH,
  planetAnchor,
  PLANET_REACH,
  wheelOf,
  WHEELS,
} from "@/components/chart-guide";
import {
  center,
  GuideOverlay,
  OVERVIEW_GAP,
  rectOf,
  type GuideNote,
  type GuideOverview,
  type GuidePoint,
  type GuideRects,
  type GuideShape,
  type GuideShapes,
} from "@/components/GuideOverlay";

interface RelationalGuideProps {
  open: boolean;
  /** The screen is waiting on the player's choice; otherwise the page clears. */
  choosing: boolean;
  /** The planet whose panel is open: the page turns from choosing a planet to
   *  choosing its action. */
  selected: PlanetName | null;
  /** The player's planets that can act. */
  actable: PlanetName[];
  opponentPlanet: PlanetName | null;
  opponentAction: Polarity | null;
  /** The planets their acting planet has a drawn line to. */
  opponentAspected: PlanetName[];
  /** The amount of their move, as the announce line states it. */
  opponentAmount: number | null;
  ruler: PlanetName;
  /** What the ruler's rule asks for this turn: the player's planets that
   *  generate Light (the Moon and the Sun), and the action on the Other that
   *  does (the rest). */
  rulerTurn: { planets: PlanetName[]; action: Polarity | null };
  onOpen: () => void;
  onClose: () => void;
}

const COPY = GUIDE_COPY.encounter;

/** The turn bar under the wheels, which the overview sits above. */
const TURN_BAR = "turn-bar";

/** What an encounter is, centred above the turn bar, between the wheels. */
const OVERVIEW: GuideOverview = {
  place: (rects, size) => {
    const bar = rects[TURN_BAR];
    return bar && { x: center(bar).x - size.width / 2, y: bar.y - OVERVIEW_GAP - size.height };
  },
  label: COPY.overview.label,
  body: <TermText text={COPY.overview.body} />,
};

/** Planets' names as alternatives: "A", "A or B", "A, B or C". */
const ALTERNATIVES = new Intl.ListFormat("en-GB", { type: "disjunction" });
function anyOf(planets: PlanetName[]): ReactNode {
  return ALTERNATIVES.formatToParts(planets).map((part, i) => (
    <Fragment key={i}>{part.type === "element" ? planetName(part.value as PlanetName) : part.value}</Fragment>
  ));
}

/** Where the chart marks the panel's place on the player's wheel. */
const PANEL_SLOT = "panel-slot-self";

/** The chart's shapes first; past them, the planet's panel, which wants its
 *  own padding. */
function encounterShape(id: string, rects: GuideRects, reachOf: (id: string) => number): GuideShape | undefined {
  const chart = chartShape(id, rects, reachOf);
  if (chart) return chart;

  const rect = rectOf(id, rects);
  if (!rect) return undefined;
  if (id === "planet-panel") return cardShape(rect);
  return undefined;
}

export function RelationalGuide({
  open,
  choosing,
  selected,
  actable,
  opponentPlanet,
  opponentAction,
  opponentAspected,
  opponentAmount,
  ruler,
  rulerTurn,
  onOpen,
  onClose,
}: RelationalGuideProps) {
  const step = selected ? "verb" : "planet";

  const notes = useMemo<GuideNote[]>(() => {
    if (!choosing || !opponentPlanet || !opponentAction || opponentAmount == null) return [];
    const planet = planetName(opponentPlanet);

    if (selected) {
      const lines = opponentAspected.map((other) => aspectAnchor("other", opponentPlanet, other));
      return [
        {
          key: "actions",
          anchor: "planet-panel",
          placement: "bottom",
          label: COPY.verb.actions.label,
          body: <TermText text={COPY.verb.actions.body} vars={{ own: planetName(selected), planet }} />,
        },
        // Every line from their acting planet is lit, and the note hangs from
        // the first; a planet with no lines has no note.
        ...(lines[0] ? [{
          key: "aspects",
          anchor: lines[0],
          spotlights: lines,
          placement: "inward" as const,
          label: COPY.verb.aspects.label,
          body: <TermText text={COPY.verb.aspects.body} />,
        }] : []),
        {
          key: "ruler",
          anchor: "ruler+rule",
          placement: "bottom",
          label: COPY.verb.ruler.label,
          // The rule, then what it asks for this turn.
          body: (
            <>
              <TermText text={COPY.verb.ruler.body} />{" "}
              <TermText
                text={COPY.verb.rulerTurn[ruler]}
                vars={{
                  planets: anyOf(rulerTurn.planets),
                  yours: rulerTurn.action && <TermText text={ACTION_NAME[rulerTurn.action]} />,
                }}
              />
            </>
          ),
        },
      ];
    }

    const move = opponentAction === "Affliction" ? COPY.planet.movePress : COPY.planet.moveEase;
    // The note hangs from their acting planet and stays on their wheel, off
    // the player's own.
    const planetNotes: GuideNote[] = [
      {
        key: "move",
        anchor: planetAnchor("other", opponentPlanet),
        placement: "inward",
        label: move.label,
        body: <TermText text={move.body} vars={{ planet, amount: opponentAmount }} />,
      },
    ];
    // Every planet that can act is lit; the note hangs from the first.
    if (actable[0]) {
      planetNotes.push({
        key: "choose",
        anchor: planetAnchor("self", actable[0]),
        spotlights: actable.map((own) => planetAnchor("self", own)),
        placement: "outward",
        label: COPY.planet.choose.label,
        body: <TermText text={COPY.planet.choose.body} />,
      });
    }
    return planetNotes;
  }, [choosing, selected, actable, opponentPlanet, opponentAction, opponentAspected, opponentAmount, ruler, rulerTurn]);

  const shapes = useMemo<GuideShapes>(() => {
    // The other's acting planet always carries its corona.
    const actingId = opponentPlanet ? planetAnchor("other", opponentPlanet) : null;
    const reachOf = (id: string) => (id === actingId ? CORONA_REACH : PLANET_REACH);

    return {
      measure: [...WHEELS, ...chartGlyphs("self"), ...chartGlyphs("other"), PANEL_SLOT, TURN_BAR],
      shape: (id, rects) => encounterShape(id, rects, reachOf),
      // A planet under the pointer opens its panel there. Once a planet is
      // selected the panel is lit, and the notes keep off it as it stands.
      avoid: (rects) => (!selected && rects[PANEL_SLOT] ? [rects[PANEL_SLOT]] : []),
      // Above or below according to which half of its wheel the planet sits
      // in, so the note leaves the wheel rather than crossing it.
      outwardFrom: (anchor, rects): GuidePoint | undefined => {
        const wheel = rects[wheelOf(anchor)];
        return wheel ? center(wheel) : undefined;
      },
      inwardWithin: (anchor, rects) => rects[wheelOf(anchor)],
    };
  }, [opponentPlanet, selected]);

  return (
    <GuideOverlay
      open={open}
      page={step}
      label={INSTRUCTION.encounter[step]}
      notes={notes}
      overview={OVERVIEW}
      shapes={shapes}
      openLabel={COPY.open}
      closeLabel={COPY.close}
      onOpen={onOpen}
      onClose={onClose}
    />
  );
}
