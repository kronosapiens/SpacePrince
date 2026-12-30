import { isInSect } from "@/game/chart";
import { ELEMENT_BUFFS, MODALITY_BUFFS } from "@/game/data";
import { FORTUNE_BONUS } from "@/game/fortune";
import type { StatRow } from "@/game/relational";
import type { PlanetName, PlanetPlacement, PlanetStats } from "@/game/types";
import { STAT_LABEL, type StatColumn } from "./interface";
import { withArticle } from "./placements";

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
 *      effect that earns Light (Mars, Venus, Mercury, Jupiter)
 *  `rulerTurn` is the sentence that follows the ruling planet's note, one per
 *  ruler: what its rule asks for this turn. The 30 words cover the note with
 *  any one of them.
 *  Variants are separate entries, never a conditional inside a string. */

const FAVORED_EFFECT = "Each point of {effect} on their chart earns one Light this turn.";
const EITHER_EFFECT = "Use {planets} to earn Light for both Damage and Healing.";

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
        body: "Their {planet} intends to damage you. If your planet reaches zero Health, the hit stops there and your planet cannot respond.",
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
        body: "Green aspects carry effects and red ones reverse them. Planets in one sign share the full effect. A hit stops if its target goes dark.",
      },
      ruler: {
        label: "The ruling planet",
        body: "Only changes to the Other's Health earn Light.",
      },
      rulerTurn: {
        Moon: EITHER_EFFECT,
        Sun: EITHER_EFFECT,
        Mercury: FAVORED_EFFECT,
        Venus: FAVORED_EFFECT,
        Mars: FAVORED_EFFECT,
        Jupiter: FAVORED_EFFECT,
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
        body: "Select a glowing circle to travel there. Stars mark relational encounters. Rosettes mark narrative encounters.",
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
      "Tap a planet to read it: the panel names its sign, its dignity there, and its stats — the small i opens fuller study notes. The arc around each planet shows its Health. Planets appear as faint outlines until they are revealed.",
      "Your planets keep their places in the twelve signs. The lines between them are aspects. Green lines carry the effect forward and red lines reverse it. A hit that brings a planet to zero Health stops there. The planet goes dark and cannot act again until it regains Health.",
    ],
  },
};

/** One grounded line per planet — its core astrological significations in a
 *  plain, textbook register (drawn from docs/writing/planets.md archetypes).
 *
 *  Aim for two lines beneath the stat table (about 68 characters). */
export const PLANET_GLOSS: Record<PlanetName, string> = {
  Sun: "Identity and vitality — the self, the will, and the urge to lead.",
  Moon: "The emotional inner life — instinct, memory, comfort, and mood.",
  Mercury: "The thinking mind — reason, language, and the exchange of ideas.",
  Venus: "Love and harmony — beauty, pleasure, and what one values.",
  Mars: "Drive and assertion — energy, courage, desire, and the force to act.",
  Jupiter: "Expansion and fortune — growth, abundance, faith, and meaning.",
  Saturn: "Limit and structure — time, discipline, boundaries, and endurance.",
};

const STUDY_DESCRIPTION = {
  testimony: "Healing determines how much Health a planet can restore.",
  affliction: "Damage determines how much Health a planet can take away.",
  resolve: "Stamina sets a planet’s maximum Health.",
  luck: "Fortune sets the chance of a bonus to Healing and Damage.",
  core: "This planet starts with the same Base stats in every chart.",
  placement: "Place shows the bonuses from this planet’s sign and sect.",
  gains: "Run shows how houses and Crossings have changed this planet’s stats.",
};

export type StudyKey = keyof typeof STUDY_DESCRIPTION;

export function describeStat(key: StudyKey, other = false): string {
  if (key === "gains" && other) return "Run shows the bonuses the Other receives on this map.";
  return STUDY_DESCRIPTION[key];
}

/** Name only the qualities that contribute to this Place value. */
function describePlace(p: PlanetPlacement, key: keyof PlanetStats): string {
  const modality = MODALITY_BUFFS[p.modality][key] ? p.modality : "";
  const element = ELEMENT_BUFFS[p.element][key] ? p.element : "";
  const factors = [modality, element].filter(Boolean).join(" ");
  if (!factors) return "Being in sect lifts it.";
  const article = /^[aeiou]/i.test(factors) ? "an" : "a";
  const sign = `${p.sign}, ${article} ${factors} sign, lifts it.`;
  return key === "luck" && isInSect(p) ? `${sign} Being in sect lifts it further.` : sign;
}

export function describeStatValue(p: PlanetPlacement, row: StatRow, column: StatColumn, other = false): string {
  const { key, core, gains } = row;
  const stat = STAT_LABEL[key];
  const name = withArticle(p.planet, "The");
  switch (column) {
    case "core": {
      const strong = key === "luck" ? 72 : key === "resolve" ? 48 : 36;
      const slight = key === "resolve" || key === "luck" ? 24 : 12;
      const quality = core >= strong ? "strong" : core <= slight ? "slight" : "modest";
      return `${name}'s ${stat} is ${quality} by nature.`;
    }
    case "placement":
      return describePlace(p, key);
    case "gains":
      return other
        ? `This map gives the Other’s ${p.planet} ${gains} extra ${stat}.`
        : `${name} has ${gains > 0 ? "gained" : "lost"} ${Math.abs(gains)} ${stat} this run.`;
    case "bonus":
      return `Fortune adds ${row.bonus} ${stat} for this encounter.`;
  }
}
