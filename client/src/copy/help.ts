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
