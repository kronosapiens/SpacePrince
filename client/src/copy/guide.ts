import type { PlanetName } from "@/game/types";

/** Guide copy — every player-facing word in the three guides
 *  (`RelationalGuide`, `MapGuide`, `NarrativeGuide`), gathered so the wording
 *  can be tuned in one place. Each screen's entries are keyed by the step the
 *  screen is waiting on, as `INSTRUCTION` is (`copy/instruction.ts`), and a
 *  step's entries are the notes on its page. Layout stays in the guides: note
 *  keys, anchors, spotlights and placements are code.
 *  Register: a page motivates what is happening — who is on the screen, what
 *  they are doing, and what the player's choice means. Say the plain thing
 *  first and attach the game's term to it second; never explain a term with
 *  another term of the game. The note on the Other's action states the
 *  amount of their move; no other note states an amount, since the screen
 *  shows its own numbers.
 *  A chart is a person, and each planet on it is a part of that person. An
 *  encounter's ruler sets what generates Light there; the wording never says
 *  the Other wants something.
 *  One plain word per term (SCREENS.md §1.2): Afflict presses, creating
 *  tension; Testify eases it; Resolve is the tension a planet can bear; a
 *  combusted planet goes dark.
 *  Casing per SCREENS.md §1.2: named quantities capped
 *  (Resolve, Fortune, Light, Afflict, Affliction, Testify, Testimony —
 *  TermText accents these,
 *  plus aspect/aspects and combust/combusted in any case);
 *  substances, processes, and stats lowercase in prose.
 *  A note runs two beats: the label names the thing, the body says what it is
 *  and what turns on it. A note is at most 30 words, label included
 *  (`tests/guide-copy.test.ts`).
 *  An `overview` is the box about a whole screen, which points at nothing: on
 *  the encounter it sits in the gap between the two charts, in a house in the open
 *  space above the scene's text.
 *  `{placeholders}` are filled by `TermText`'s `vars`, each only in the notes
 *  named; written anywhere else, one renders as nothing:
 *    encounter.planet.movePress, moveEase — {planet} the Other's acting
 *      planet; {amount} the amount of its move
 *    encounter.verb.actions — {own} the player's chosen planet; {planet}
 *    encounter.verb.rulerTurn — {planets} the player's planets that generate
 *      Light this turn (the Moon's and the Sun's sentences); {yours} the
 *      action that generates Light (the rest)
 *  `rulerTurn` is the sentence that follows the ruling planet's note, one per
 *  ruler: what its rule asks for this turn. The 30 words cover the note with
 *  any one of them.
 *  Variants are separate entries, never a conditional inside a string. */

export const GUIDE_COPY = {
  encounter: {
    open: "Study this encounter",
    close: "Close encounter guide",
    overview: {
      label: "A relational encounter",
      body: "An encounter between yourself and another. The motions of planets represent dynamics between people.",
    },
    planet: {
      movePress: {
        label: "The other's action",
        body: "Their {planet} intends to press you, creating tension through Afflict. Their action is fixed, and will resolve after yours.",
      },
      moveEase: {
        label: "The other's action",
        body: "Their {planet} intends to ease you, relieving tension through Testify. Their action is fixed, and will resolve after yours.",
      },
      choose: {
        label: "Choose a planet to respond",
        body: "Choose which planet receives their action and sends a response. The gray arc shows Resolve, the tension the planet can bear.",
      },
    },
    verb: {
      actions: {
        label: "Choose your planet's response",
        body: "Choose how your planet responds. Afflict creates tension, reducing remaining Resolve, while Testify eases it.",
      },
      aspects: {
        label: "The lines between planets",
        body: "The lines are Aspects, which carry effects between planets. Green keeps the effect, red inverts, and angle dissipates.",
      },
      ruler: {
        label: "The ruling planet",
        body: "This planet rules the encounter and decides what generates Light.",
      },
      rulerTurn: {
        Moon: "This turn, {planets} does, with any action.",
        Sun: "This turn, {planets} does, with any action.",
        Mercury: "This turn, {yours} does, from any planet.",
        Venus: "This encounter, Testify does, from any planet.",
        Mars: "This encounter, Afflict does, from any planet.",
        Jupiter: "This turn, {yours} does, from any planet.",
        Saturn: "This encounter, combusting any of their planets does.",
      } satisfies Record<PlanetName, string>,
    },
  },

  map: {
    open: "Study this map",
    close: "Close map guide",
    node: {
      here: {
        label: "You are here",
        body: "You travel a map gathering Light.",
      },
      reachable: {
        label: "Choose your next encounter",
        body: "The glowing circles are where you can go next. Choose one to see what it holds.",
      },
    },
    card: {
      kind: {
        label: "This encounter",
        body: "Relational encounters put you face-to-face with another, while narrative encounters put you inside a story.",
      },
    },
  },

  narrative: {
    open: "Study this scene",
    close: "Close scene guide",
    overview: {
      label: "A narrative encounter",
      body: "A scene in one of the twelve houses, the domains of a life. Here you may seek ease, repair, or growth.",
    },
    option: {
      choose: {
        label: "Choose your response",
        body: "Choices may restore or revive planets, or increase their stats, in exchange for Light or taking tension.",
      },
    },
    target: {
      planet: {
        label: "Choose a planet",
        body: "This choice affects one planet only. Choose a planet, or click away to go back.",
      },
    },
  },
} as const;
