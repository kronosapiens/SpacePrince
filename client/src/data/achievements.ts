export const BRIGHTEST_STAR_LIGHT = 1440;

/** IDs are one-based positions in the Prince's bitmap and artwork. */
export const MARK = {
  firstSteps: 1, seven: 2, farShore: 3, lastEmber: 4, unscathed: 5, brightestStar: 6,
  hardKindness: 7, wholeChoir: 8, perfectAccord: 9, sevenVoices: 10, reaper: 11, changeOfHeart: 12,
  zodiac: 13, musicOfTheSpheres: 14, festival: 15, longWayHome: 16, treeOfLife: 17, philosophersStone: 18,
  ascetic: 19, pacifist: 20, conqueror: 21, hermit: 22, devotee: 23, shepherd: 24,
} as const;

export const ACHIEVEMENT_CATEGORIES = ["Milestones", "Mastery", "Exploration", "Commitments"] as const;
export type AchievementCategory = (typeof ACHIEVEMENT_CATEGORIES)[number];

export const ACHIEVEMENTS = Object.values(MARK).map((id) => ({
  id, category: ACHIEVEMENT_CATEGORIES[Math.floor((id - 1) / 6)]!,
}));
export type Achievement = (typeof ACHIEVEMENTS)[number];

export function achievementBit(id: Achievement["id"]): number {
  return 1 << (id - 1);
}
