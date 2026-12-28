import { ELEMENT_BUFFS, MODALITY_BUFFS } from "@/game/data";
import { FORTUNE_BONUS } from "@/game/fortune";
import type { PlanetName, PlanetPlacement, PlanetStats } from "@/game/types";
import { CROSSING, STAT_LABEL } from "./interface";

export const ABOUT = {
  title: "About",
  paragraphs: [
    "Space Prince is a browser-based video game which uses astrological concepts and puzzle mechanics to express the relational interplay of self and other. Players begin by entering their time and place of birth to create a globally unique avatar, their “Space Prince,” whose traits are drawn from their own astrological birth chart.",
    "Gameplay has two modes. The first is a relational “call and response” in which you navigate an abstracted interaction with another human being, using the placement of your planets to “press” or “ease” your counterparty. The second is a narrative experience where you make dialogue selections in response to scenarios drawn from the symbolism of astrological houses.",
    "Gameplay evokes the journey of Siddhartha in Hermann Hesse’s classic novel: in living through a sequence of experiences and relationships, the young prince grows along the path of enlightenment. Rather than growing in power to dominate fictional enemies, players gather “light” by acting in alignment with their surroundings.",
    "At the end of the game, the player’s light becomes a permanent star.",
  ],
};

/** Accessible names for the guide overlays and headings on mobile. */
export const GUIDE_LABEL = {
  encounter: {
    planet: "Choose a planet to respond",
    verb: "Choose Damage or Heal",
  },
  narrative: {
    target: "Choose a planet",
    exchange: "Choose a response",
    first: "Choose the first planet",
    second: "Choose the second planet",
    student: "Choose a learning planet",
    teacher: "Choose a teaching planet",
    ready: "Press Continue to confirm",
  },
  map: "Choose where to go next",
} as const;

/** Guide notes are keyed by the step the screen is waiting on.
 *  Layout, anchors and spotlights stay in the guide components.
 *  Register: a page motivates what is happening — who is on the screen, what
 *  they are doing, and what the player's choice means. Say the plain thing
 *  first and attach the game's term to it second; never explain a term with
 *  another term of the game. The note on the Other's action states the
 *  amount of their move. The note on the pale yellow symbol explains the Fortune bonus.
 *  A chart is a person, and each planet on it is a part of that person. An
 *  encounter's ruler sets what generates Light there; the wording never says
 *  the Other wants something.
 *  One plain word per term (screens.md §1.2): Damage wears down Health,
 *  what a planet has left; Heal restores it; a planet that runs out of
 *  Health goes dark.
 *  Casing per screens.md §1.2: names capped — the actions Damage and Heal,
 *  the stats Damage, Healing, Stamina and Fortune, Health, Light; verb forms (damage
 *  you, heals, healing the Other), substances and processes lowercase in prose.
 *  TermText marks each stat with its element and accents Health, Light,
 *  aspects and the action verbs.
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
        body: `Your planet receives their action before responding. The bright arc shows Health. A pale yellow symbol means Fortune adds ${FORTUNE_BONUS} Damage and Healing.`,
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
        Saturn: "Each time one of their planets goes dark, you gain its Stamina in Light.",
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
        body: "Meet another to earn Light or enter a house to see what it offers. A house may cost you Health or Light.",
      },
    },
  },

  narrative: {
    open: "Study this scene",
    close: "Close scene guide",
    exchange: {
      label: "Choose a response",
      body: "Read what each choice costs or gives you. A planet at full Health can open an extra response in its house of Joy.",
    },
    target: {
      label: "Choose a planet",
      body: "Hover to preview the change. Stamina sets how much Health a planet can hold. Gaining Stamina alone leaves its Health unchanged.",
    },
    first: {
      label: "Choose the first planet",
      body: "Follow the prompt to choose the first planet. The chart then shows which others can join it.",
    },
    second: {
      label: "Choose the second planet",
      body: "Hover to preview both changes. Select the first planet again to start over.",
    },
    student: {
      label: "Choose a student",
      body: "Choose the planet you want to teach. A lesson leaves both planets’ Health unchanged.",
    },
    teacher: {
      label: "Choose a teacher",
      body: "The teacher needs more of the stat than the student. With the Moon’s Joy, both gain Healing.",
    },
    ready: {
      label: "Review your choice",
      body: "Press Continue to confirm, or click away to start over.",
    },
  },
} as const;

/** Screen-help copy — the chart study's "?" card. The gameplay surfaces
 *  teach themselves with a guide overlay instead (`GuideOverlay`).
 *  Every card runs three beats:
 *    1. one sentence — the screen's purpose in the run, carrying stakes
 *       (the test: it should survive with the title deleted);
 *    2. two-three sentences — goals and affordances in one breath;
 *    3. a slightly longer close — the concepts that change decisions,
 *       never a systems manual (previews teach the numbers).
 *  Chrome register: plain second-person help, accurate to mechanics.md.
 *  Player-facing vocabulary is encounter / self / other —
 *  Health worn down and restored; adversary is an internal dev term. Casing per screens.md §1.2: names
 *  capped (the actions Damage and Heal, the stats Damage and Healing, Health, Fortune, Light);
 *  verb forms (damages, healed), substances and processes lowercase in prose. TermText
 *  accents Health, Fortune, Light and every form of damage and heal. */

export type HelpScreen = "chart";

export const SCREEN_HELP: Record<HelpScreen, { title: string; paragraphs: string[] }> = {
  chart: {
    title: "The Chart",
    paragraphs: [
      "Your chart is the character sheet, the save file, and the artifact you keep — one object, and everything in the game reads from it.",
      "Tap a planet to read it: the panel names its sign, its dignity there, and its stats — the small i opens fuller study notes. The arc around each planet shows its Health. Planets drawn as faint outlines have not yet unlocked.",
      "Your planets keep their places in the twelve signs. The lines between them are aspects. Green lines carry the effect forward and red lines reverse it. A planet passes on even the hit that brings it to zero Health. It then goes dark and cannot act or pass on another effect until it regains Health.",
    ],
  },
};

/** One grounded line per planet — its core astrological significations in a
 *  plain, textbook register (drawn from docs/writing/planets.md archetypes).
 *
 *  Two lines in the panel, so keep each under ~68 characters: the gloss sits
 *  above a fixed table in a card whose width is set by that table, and a third
 *  line pushes everything below it down. */
export const PLANET_GLOSS: Record<PlanetName, string> = {
  Sun: "Identity and vitality — the self, the will, and the urge to lead.",
  Moon: "The emotional inner life — instinct, memory, comfort, and mood.",
  Mercury: "The thinking mind — reason, language, and the exchange of ideas.",
  Venus: "Love and harmony — beauty, pleasure, and what one values.",
  Mars: "Drive and assertion — energy, courage, desire, and the force to act.",
  Jupiter: "Expansion and fortune — growth, abundance, faith, and meaning.",
  Saturn: "Limit and structure — time, discipline, boundaries, and endurance.",
};

// Per-stat provenance copy — the astrology behind a single number, so a tap
// teaches which sign quality lifts a stat (mechanics.md §4: each element/
// modality "expresses" one stat). Composed, never hand-authored per combination.

const article = (s: string) => (/^[aeiou]/i.test(s) ? "an" : "a");

/** Prose for the per-stat drop-down: the planet's innate level and the sign
 *  qualities that lift it. The stat's name is the metric's name, so there is no
 *  "expressed as" translation left to state. */
export function describeStat(p: PlanetPlacement, key: keyof PlanetStats): string {
  const word = STAT_LABEL[key];
  const core = p.base[key];
  const strong = key === "luck" ? 72 : key === "resolve" ? 48 : 36;
  const slight = key === "resolve" || key === "luck" ? 24 : 12;
  const coreQual = core >= strong ? "strong" : core <= slight ? "slight" : "modest";
  // Qualitative only — the numbers sit in the table right above this prose.
  const parts = [`${p.planet}'s ${word} is ${coreQual} by nature.`];

  const el = ELEMENT_BUFFS[p.element][key];
  const mod = MODALITY_BUFFS[p.modality][key];
  const sect =
    key === "luck" ? p.buffs.luck - ELEMENT_BUFFS[p.element].luck - MODALITY_BUFFS[p.modality].luck : 0;

  if (el + mod > 0) {
    // Name only the contributing qualities (modality before element, the way
    // signs are spoken — "a Cardinal Fire sign").
    const factors = [mod ? p.modality : "", el ? p.element : ""].filter(Boolean).join(" ");
    parts.push(`${p.sign}, ${article(factors)} ${factors} sign, lifts it.`);
  }
  if (sect > 0) {
    parts.push(el + mod > 0 ? "Sect lifts it further." : "Sect lifts it.");
  }
  return parts.join(" ");
}
