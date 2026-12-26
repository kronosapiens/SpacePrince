import { FORTUNE_BONUS } from "@/game/fortune";
import type { PlanetName } from "@/game/types";
import { DRAFT_HOUSES } from "@/routes";
import { CROSSING } from "./crossing";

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
 *  amount of their move. The note on the gold symbol explains the Fortune bonus.
 *  A chart is a person, and each planet on it is a part of that person. An
 *  encounter's ruler sets what generates Light there; the wording never says
 *  the Other wants something.
 *  One plain word per term (screens.md §1.2): Damage wears down Health,
 *  what a planet has left; Heal restores it; a planet that runs out of
 *  Health goes dark.
 *  Casing per screens.md §1.2: names capped — the actions Damage and Heal,
 *  the stats Damage and Healing, Health, Fortune, Light; verb forms (damage
 *  you, heals, healing the Other), substances and processes lowercase in prose.
 *  TermText accents Health, Fortune and Light, and in any case every form of
 *  damage and heal, plus aspect and aspects.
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
 *      Light this turn (the Moon's and the Sun's sentences); {effect} the
 *      effect that must outweigh the other (Mars, Venus, Mercury, Jupiter)
 *  `rulerTurn` is the sentence that follows the ruling planet's note, one per
 *  ruler: what its rule asks for this turn. The 30 words cover the note with
 *  any one of them.
 *  Variants are separate entries, never a conditional inside a string. */

const NET_EFFECT = "Damage and Healing offset each other across their chart. Earn the difference if {effect} is greater this turn.";
const EITHER_EFFECT = "Use {planets} to earn the difference between total Damage and Healing in either direction.";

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
        body: "Their {planet} intends to damage you. At zero Health, your planet goes dark and cannot respond.",
      },
      moveEase: {
        label: "The other's action",
        body: "Their {planet} intends to heal you, restoring your Health.",
      },
      choose: {
        label: "Choose a planet to respond",
        body: `Your planet receives their action before responding. The gray arc shows Health. A planet with a gold symbol gains ${FORTUNE_BONUS} Damage and Healing.`,
      },
    },
    verb: {
      actions: {
        label: "Choose your planet's response",
        body: "Choose how your planet responds. Damage wears down Health, while Heal restores it.",
      },
      aspects: {
        label: "The lines between planets",
        body: "Aspects carry effects between planets. Green keeps the effect and red reverses it. Planets in the same sign share the full effect.",
      },
      ruler: {
        label: "The ruling planet",
        body: "Only changes to the Other's Health earn Light.",
      },
      rulerTurn: {
        Moon: EITHER_EFFECT,
        Sun: EITHER_EFFECT,
        Mercury: NET_EFFECT,
        Venus: NET_EFFECT,
        Mars: NET_EFFECT,
        Jupiter: NET_EFFECT,
        Saturn: "Each time one of their planets goes dark, you gain its max Health in Light.",
      } satisfies Record<PlanetName, string>,
    },
  },

  map: {
    open: "Study this map",
    close: "Close map guide",
    node: {
      here: {
        label: "You are here",
        body: "Gather Light as you travel. Between maps, spend it at The Crossing to restore your planets’ Health.",
      },
      reachable: {
        label: "Choose your next stop",
        body: "Choose a glowing circle. A star marks a relational encounter. A coin marks a narrative encounter.",
      },
    },
    card: {
      crossing: {
        label: CROSSING.title,
        body: "Spend Light to restore Health. You can also release one stat gain per planet for Light. At the last Crossing, release all gains.",
      },
      kind: {
        label: "This encounter",
        body: DRAFT_HOUSES
          ? "Meet another to earn Light or enter a house to see what it offers. A house may cost you Health or Light."
          : "Meet another to earn Light or visit a house to train your planets. You discover the ruler or house when you arrive.",
      },
    },
  },

  narrative: {
    open: "Study this scene",
    close: "Close scene guide",
    exchange: {
      label: "Train your planets",
      body: `Choose a response. Gold symbols save up to ${FORTUNE_BONUS} Health on fixed costs.`,
    },
    target: {
      label: "Choose a planet",
      body: "Hover to preview the change. Gains last until you release them or the run ends.",
    },
    communication: {
      first: {
        label: "Choose a teacher",
        body: "The teacher pays Health. It needs a higher stat than the planet it teaches.",
      },
      second: {
        label: "Choose a student",
        body: "This planet gains the stat. Select the teacher again to change it.",
      },
    },
    home: {
      first: {
        label: "The first planet",
        body: "Both planets pay Health and gain max Health. Hover to see the first planet’s cost.",
      },
      second: {
        label: "The second planet",
        body: "Hover to compare both costs. Select the first planet again to change it.",
      },
    },
    relationships: {
      first: {
        label: "The first planet",
        body: "It gains Healing and must stay lit. Hover to see what it pays.",
      },
      second: {
        label: "The second planet",
        body: "It gains Damage. Hover to preview both costs. Select the first planet again to change it.",
      },
    },
    transformation: {
      first: {
        label: "Choose a lit planet",
        body: "It pays Health and gains max Health. A dark planet will give up Damage for it.",
      },
      second: {
        label: "Choose a dark planet",
        body: "It gives up Damage and stays dark. Select the first planet again to change it.",
      },
    },
    ready: {
      label: "Review your choice",
      body: "Press Continue to confirm, or click away to start over.",
    },
  },
} as const;
