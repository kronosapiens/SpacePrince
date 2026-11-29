/** Guide copy — every player-facing word in the three guides
 *  (`RelationalGuide`, `MapGuide`, `NarrativeGuide`), gathered so the wording
 *  can be tuned in one place. Each screen's entries are keyed by the step the
 *  screen is waiting on, as `INSTRUCTION` is (`copy/instruction.ts`), and a
 *  step's entries are the notes on its page. Layout stays in the guides: note
 *  keys, anchors, spotlights and placements are code.
 *  Register: a page motivates what is happening — who is on the screen, what
 *  they are doing, and what the player's choice means. Say the plain thing
 *  first and attach the game's term to it second; never explain a term with
 *  another term of the game. State no amounts: the screen shows its own
 *  numbers.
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
 *  `{placeholders}` are filled by `TermText`'s `vars`:
 *    encounter — {planet} the Other's acting planet; {amount} the amount of
 *      its move; {own} the player's chosen planet
 *  `**…**` marks the words that name the choice a page waits on; they glow
 *  and breathe with the planets and stops the player can click.
 *  Variants are separate entries, never a conditional inside a string. */

export const GUIDE_COPY = {
  encounter: {
    open: "Study this encounter",
    close: "Close encounter guide",
    overview: {
      label: "A relational encounter",
      body: "An encounter between yourself and another. The actions of planets represent dynamics between people.",
    },
    planet: {
      movePress: {
        label: "The other's action",
        body: "Their {planet} will press your chart, creating {amount} tension via Afflict.",
      },
      moveEase: {
        label: "The other's action",
        body: "Their {planet} will ease your chart, relieving {amount} tension via Testify.",
      },
      choose: {
        label: "Choose a planet to respond",
        body: "**Choose** a planet to receive their action, and send a response. The gray arc shows Resolve, the tension a planet can bear.",
      },
    },
    verb: {
      actions: {
        label: "Choose your planet's response",
        body: "**Choose** how your {own} responds to their {planet}. Afflict presses, creating tension, while Testify eases.",
      },
      ruler: {
        label: "The ruling planet",
        body: "A planet rules each encounter and decides what generates Light, your score.",
      },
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
