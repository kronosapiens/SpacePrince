import { BRIGHTEST_STAR_LIGHT, MARK, type Achievement } from "@/data/achievements";
import { DRAFT_HOUSES } from "@/routes";

export const MARKS = {
  title: "Achievements",
  prince: "Prince",
  earned: "Earned",
  unearned: "Unearned",
  hidden: "???",
  run: "This run",
  map: "This map",
};

const ACHIEVEMENT_COPY: Record<Achievement["id"], { name: string; condition: string }> = {
  [MARK.firstSteps]: { name: "First Steps", condition: "Complete your first map." },
  [MARK.seven]: { name: "The Seven", condition: "Unlock all seven planets." },
  [MARK.farShore]: { name: "The Far Shore", condition: "Complete a seven-map run." },
  [MARK.lastEmber]: { name: "The Last Ember", condition: "Go from seven lit planets to one, then return to seven in the same run." },
  [MARK.unscathed]: { name: "Unscathed", condition: "Complete the fourth map or a later one, meeting at least three Others without any of your planets going dark on that map." },
  [MARK.brightestStar]: { name: "The Brightest Star", condition: `Complete a run with at least ${BRIGHTEST_STAR_LIGHT} Light remaining.` },

  [MARK.hardKindness]: { name: "A Hard Kindness", condition: "With one Heal, restore the target’s Health and bring another planet to zero through a hard aspect." },
  [MARK.wholeChoir]: { name: "The Whole Choir", condition: "Generate Light from all seven of the Other’s planets with one action." },
  [MARK.perfectAccord]: { name: "Perfect Accord", condition: "Generate Light on every turn of an encounter lasting at least five turns." },
  [MARK.sevenVoices]: { name: "Seven Voices", condition: "Generate Light with each of your seven planets on a single map." },
  [MARK.reaper]: { name: "The Reaper", condition: "Under Saturn, bring three of the Other’s planets to zero Health with a single action." },
  [MARK.changeOfHeart]: { name: "A Change of Heart", condition: "Through house exchanges, reverse which of a planet’s Damage and Healing was greater at the start of the run, then generate Light with its newly stronger action." },

  [MARK.zodiac]: { name: "The Zodiac", condition: "Visit all twelve houses in one run." },
  [MARK.musicOfTheSpheres]: { name: "The Music of the Spheres", condition: "Generate Light under all seven rulers in one run." },
  [MARK.festival]: {
    name: "A Festival",
    condition: DRAFT_HOUSES
      ? "Choose the Joy response in three different houses in one run."
      : "Gain Fortune from Joy in three different houses in one run.",
  },
  [MARK.longWayHome]: { name: "The Long Way Home", condition: "Visit every node on a map with at least ten nodes." },
  [MARK.treeOfLife]: { name: "The Tree of Life", condition: "Complete a map laid out as the canonical Sephiroth tree." },
  [MARK.philosophersStone]: { name: "The Philosopher’s Stone", condition: "Grow all four stats of a single planet in one run." },

  [MARK.ascetic]: { name: "The Ascetic", condition: "Complete a seven-map run without spending Light." },
  [MARK.pacifist]: { name: "The Pacifist", condition: "Complete the first four maps choosing only Heal against Others." },
  [MARK.conqueror]: { name: "The Conqueror", condition: "By the end of the fourth map, bring every planet of at least three Others to zero Health." },
  [MARK.hermit]: { name: "The Hermit", condition: "Complete two consecutive maps without entering a house." },
  [MARK.devotee]: { name: "The Devotee", condition: "Complete the fourth map or a later one, meeting at least three Others and using the same planet for every turn on that map." },
  [MARK.shepherd]: { name: "The Shepherd", condition: "Complete a seven-map run with all seven planets lit at the end." },
};

export function achievementCopy(id: Achievement["id"], earned: boolean) {
  return id === MARK.treeOfLife && !earned ? { name: MARKS.hidden, condition: "" } : ACHIEVEMENT_COPY[id];
}
