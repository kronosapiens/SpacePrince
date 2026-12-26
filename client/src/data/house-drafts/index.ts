import type { SignName } from "@/game/types";

type Response = "A" | "B" | "C" | "D" | "E" | "F";
type Triple = [Response, Response, Response];
type Pair = `${Response}${Response}`;

/** A Damage sacrifice must leave the donor at least 12 Damage, even when dark. */
type PlanetEffect =
  | { target: "dark"; revive: number; damageCost?: never }
  | { target: "dark"; damageCost: number; revive?: never }
  | {
      /** An unlocked recipient may be dark. A student and teacher are distinct
       *  unlocked planets, at least one lit. The teacher has strictly more of
       *  the taught stat and gains it only when listed alongside the student.
       *  Lessons leave Health unchanged.
       *  For lowestStat, the offered stat must be the lit planet’s lowest
       *  among Constitution, Healing and Damage. A leader ranks first among lit
       *  planets in the offered stat. Both comparisons include ties. */
      target: "lit" | "leastHealth" | "unlocked" | "student" | "teacher" | "lowestStat" | "leader";
      healthCost?: number | "all";
      damageCost?: number;
      /** Give up only Constitution gained this run. Reduce capacity first.
       *  The new cap must leave room to restore at least one Health. */
      earnedConstitutionCost?: number;
      restore?: number;
      constitution?: number;
      damage?: number;
      healing?: number;
      fortune?: number;
    };

interface Offer {
  /** One effect per distinct planet. No planets and no cost means leave. */
  planets: [] | [PlanetEffect] | [PlanetEffect, PlanetEffect];
  lightCost?: number;
}

export interface HouseDraft {
  house: number;
  group: "angular" | "favorable" | "averse";
  sets: [Triple, Triple];
  offers: Record<Response, Offer>;
  /** First letter from the first set, second from the second set. */
  pairs: Record<"unfavorable" | "ordinary" | "favorable", Pair[]>;
  /** Extra response when the house's joy planet is unlocked and at full Health. */
  joy?: Offer;
  example: {
    sign: SignName;
    text: string;
    lines: Record<Response, string> & { joy?: string };
  };
}

const lessonPairs: HouseDraft["pairs"] = {
  unfavorable: ["AD", "AE", "AF"],
  ordinary: ["AD", "AE", "AF", "BD", "BE", "BF"],
  favorable: ["BD", "BE", "BF", "CD", "CE", "CF"],
};

/** Proposed choices for #111. Live encounters still use house-offers.ts. */
export const HOUSE_DRAFTS: HouseDraft[] = [
  { // IV · Home — provide for one or two
    house: 4,
    group: "angular",
    sets: [["A", "B", "C"], ["D", "E", "F"]],
    offers: {
      A: { planets: [{ target: "lit", restore: 24 }] },
      B: { planets: [{ target: "lit", healthCost: 24, constitution: 24 }] },
      C: { planets: [{ target: "lit", restore: 12, constitution: 12 }] },
      D: { planets: [{ target: "lit", restore: 12 }, { target: "lit", restore: 12 }] },
      E: { planets: [
        { target: "lit", healthCost: 12, constitution: 12 },
        { target: "lit", healthCost: 12, constitution: 12 },
      ] },
      F: { planets: [{ target: "lit", restore: 12 }, { target: "lit", constitution: 12 }] },
    },
    pairs: {
      unfavorable: ["BE"],
      ordinary: ["AE", "BD", "BF", "CE"],
      favorable: ["AD", "AF", "CD", "CF"],
    },
    example: {
      sign: "Cancer",
      text: "Your grandmother’s blanket has come to you full of holes. A cousin remembers curling up under it with you to listen to the rain.",
      lines: {
        A: "Curl up under it, holes and all.",
        B: "Spend the night quilting it into a winter coat.",
        C: "Make yourself a shawl and wear it home.",
        D: "Pull the blanket over both of you.",
        E: "Cut it in two and each mend a half.",
        F: "Tuck it around your sleeping cousin. Keep a square for your coat.",
      },
    },
  },
  { // VI · Labor — undertake the work or find relief
    house: 6,
    group: "averse",
    sets: [["A", "C", "D"], ["B", "E", "F"]],
    offers: {
      A: { planets: [{ target: "lit", healthCost: 12 }] },
      B: { planets: [], lightCost: 12 },
      C: { planets: [{ target: "lit", healthCost: 24, constitution: 12 }] },
      D: { planets: [{ target: "lit", healthCost: 12 }, { target: "lit", restore: 24 }] },
      E: { planets: [{ target: "lit", restore: 12 }] },
      F: { planets: [] },
    },
    pairs: {
      unfavorable: ["AB", "CB", "DB"],
      ordinary: ["CF", "DF"],
      favorable: ["CE", "DE"],
    },
    joy: { planets: [{ target: "lit", restore: 12, damage: 12 }] },
    example: {
      sign: "Cancer",
      text: "Last night’s rain soaked the children’s blanket fort. Every time you hang a blanket out to dry, they put the roof back on.",
      lines: {
        A: "Hang the roof back on the line.",
        B: "Give the blankets a little of your own warmth.",
        C: "Wring out the heaviest blankets by hand.",
        D: "Take over for the woman whose hands are shaking.",
        E: "Crawl under the first dry blanket.",
        F: "Leave the blankets to the wind.",
        joy: "Challenge the children to see who can wring out the most blankets.",
      },
    },
  },
  { // XI · Friendship — immediate help or a lasting lesson
    house: 11,
    group: "favorable",
    sets: [["A", "B", "C"], ["D", "E", "F"]],
    offers: {
      A: { planets: [{ target: "lit", restore: 12 }] },
      B: { planets: [{ target: "leastHealth", restore: 24 }] },
      C: { planets: [{ target: "dark", revive: 12 }] },
      D: { planets: [{ target: "lit", constitution: 12 }] },
      E: { planets: [{ target: "lit", healing: 12 }] },
      F: { planets: [{ target: "lit", damage: 12 }] },
    },
    pairs: lessonPairs,
    joy: { planets: [{ target: "lit", fortune: 24 }] },
    example: {
      sign: "Cancer",
      text: "You’re the last to swim back from the buoy. Your knees are shaking, and your friends have brought one towel and a great deal of advice.",
      lines: {
        A: "Wrap yourself in the towel.",
        B: "Let them carry you up the beach.",
        C: "Wake the friend who slept through the swim.",
        D: "Learn to float when you tire.",
        E: "Learn to soothe a sting.",
        F: "Learn the kick that breaks through a wave.",
        joy: "Point to the island beyond the buoy. “Next summer?”",
      },
    },
  },
  { // VII · Relationships — bear the cost or share it
    house: 7,
    group: "angular",
    sets: [["A", "B", "C"], ["D", "E", "F"]],
    offers: {
      A: { planets: [{ target: "lit", healthCost: 24, healing: 12 }, { target: "unlocked", damage: 12 }] },
      B: { planets: [{ target: "lit", healthCost: 12 }, { target: "lit", restore: 24 }] },
      C: { planets: [{ target: "lit", healing: 12 }] },
      D: { planets: [
        { target: "lit", healthCost: 12, healing: 12 },
        { target: "lit", healthCost: 12, damage: 12 },
      ] },
      E: { planets: [
        { target: "lit", healthCost: 12, damage: 12 },
        { target: "lit", healthCost: 12, damage: 12 },
      ] },
      F: { planets: [{ target: "lit", restore: 12 }, { target: "lit", restore: 12 }] },
    },
    pairs: {
      unfavorable: ["AD", "AE", "BD", "BE"],
      ordinary: ["AF", "BF", "CD", "CE"],
      favorable: ["CF"],
    },
    example: {
      sign: "Libra",
      text: "Your oldest friend calls to you from across the river. “Why am I always the one who gets wet?”",
      lines: {
        A: "Wade all the way across.",
        B: "Carry your friend back on your shoulders.",
        C: "Sit down on your bank and listen.",
        D: "Meet in the middle.",
        E: "Race each other upstream.",
        F: "Dangle your feet in the water and talk until dusk.",
      },
    },
  },
  { // III · Communication — use a signal now or pass it on
    house: 3,
    group: "favorable",
    sets: [["A", "B", "C"], ["D", "E", "F"]],
    offers: {
      A: { planets: [{ target: "lit", restore: 12 }] },
      B: { planets: [{ target: "lit", restore: 12 }, { target: "lit", restore: 12 }] },
      C: { planets: [{ target: "lit", restore: 24 }] },
      D: { planets: [{ target: "student", constitution: 12 }] },
      E: { planets: [{ target: "student", healing: 12 }] },
      F: { planets: [{ target: "student", damage: 12 }] },
    },
    pairs: lessonPairs,
    joy: { planets: [{ target: "student", healing: 12 }, { target: "teacher", healing: 12 }] },
    example: {
      sign: "Gemini",
      text: "Your little sister has learnt to whistle through her teeth. “Now teach me one that means something,” she says.",
      lines: {
        A: "Whistle for a rest.",
        B: "Trade calls all the way home.",
        C: "Give the long whistle that means you can sleep in.",
        D: "Teach her to hold the note over the hill.",
        E: "Teach her the call that brings the dogs home.",
        F: "Teach her the one that scatters the crows.",
        joy: "Whistle the first half of your mother’s tune. Let your sister finish it.",
      },
    },
  },
  { // XII · The Hidden — withdraw or stay in reach
    house: 12,
    group: "averse",
    sets: [["A", "B", "C"], ["D", "E", "F"]],
    offers: {
      A: { planets: [{ target: "lit", healthCost: 12 }] },
      B: { planets: [{ target: "lit", healthCost: "all", constitution: 24 }] },
      C: { planets: [{ target: "lit", healthCost: "all" }, { target: "dark", revive: 24 }] },
      D: { planets: [], lightCost: 12 },
      E: { planets: [] },
      F: { planets: [{ target: "dark", revive: 24 }], lightCost: 24 },
    },
    pairs: {
      unfavorable: ["AD", "BD", "BF"],
      ordinary: ["BE"],
      favorable: ["BE", "CE", "CF"], // BE remains possible with no dark planet.
    },
    joy: { planets: [{ target: "lit", constitution: 12 }] },
    example: {
      sign: "Cancer",
      text: "You’re halfway across the causeway to a little island, and the tide is rising. On the lighthouse porch, the keeper has set out two chairs again.",
      lines: {
        A: "Wade back through the rising water.",
        B: "Cross now and let the sea close behind you.",
        C: "Take the keeper’s watch and send them ashore.",
        D: "Hold back the tide until the path is clear.",
        E: "Turn back and wait on the shore for low tide.",
        F: "Light the keeper’s way back to the mainland.",
        joy: "Take the other chair.",
      },
    },
  },
  { // I · Self — put on a show or draw them close
    house: 1,
    group: "angular",
    sets: [["A", "B", "C"], ["D", "E", "F"]],
    offers: {
      A: { planets: [{ target: "lit", constitution: 12 }] },
      B: { planets: [{ target: "lit", healthCost: 12, damage: 24 }] },
      C: { planets: [{ target: "lit", healthCost: 12, healing: 24 }] },
      D: { planets: [{ target: "lit", healthCost: 12, constitution: 24 }] },
      E: { planets: [{ target: "lit", healing: 12 }] },
      F: { planets: [{ target: "lit", damage: 12 }] },
    },
    pairs: {
      unfavorable: ["BD", "CD"],
      ordinary: ["AD", "BE", "BF", "CE", "CF"],
      favorable: ["AE", "AF"],
    },
    joy: { planets: [{ target: "lit", fortune: 12 }] },
    example: {
      sign: "Taurus",
      text: "Someone you’ve been admiring asks if you can sing. The whole picnic goes quiet, down to the lambs in the grass.",
      lines: {
        A: "Sing a whole verse in one breath.",
        B: "Sing every pear off the tree.",
        C: "Sing until even the sore feet dance.",
        D: "Take their hand and hum till sundown.",
        E: "Sing a restless lamb to sleep.",
        F: "Crack a walnut with a whisper.",
        joy: "Answer in the voice of a lamb.",
      },
    },
  },
  { // IX · Pilgrimage — accept help or learn what comes least easily
    house: 9,
    group: "favorable",
    sets: [["A", "B", "C"], ["D", "E", "F"]],
    offers: {
      A: { planets: [{ target: "lit", restore: 12 }] },
      B: { planets: [{ target: "lit", restore: 24 }] },
      C: { planets: [{ target: "dark", revive: 12 }] },
      D: { planets: [{ target: "lowestStat", constitution: 12 }] },
      E: { planets: [{ target: "lowestStat", healing: 12 }] },
      F: { planets: [{ target: "lowestStat", damage: 12 }] },
    },
    pairs: lessonPairs,
    joy: { planets: [{ target: "lit", constitution: 12, restore: 12 }] },
    example: {
      sign: "Capricorn",
      text: "You reach the foot of the mountain everyone dreams of climbing. A goat watches you slide back down the first few feet.",
      lines: {
        A: "Sit beside the goat for a while.",
        B: "Let it lead you to a sheltered place to sleep.",
        C: "Send it back for the traveler who fell behind.",
        D: "Learn to climb all day on a mouthful of grass.",
        E: "Learn to tend a bruised hoof.",
        F: "Learn to split the ice with a kick.",
        joy: "Tell the goat, “I’ll see you at the top.”",
      },
    },
  },
  { // VIII · Transformation — stake the tree or keep the bows
    house: 8,
    group: "averse",
    sets: [["A", "B", "C"], ["D", "E", "F"]],
    offers: {
      A: { planets: [{ target: "lit", healthCost: 12 }] },
      B: { planets: [{ target: "lit", damageCost: 12, constitution: 24 }] },
      C: { planets: [{ target: "lit", constitution: 24 }, { target: "dark", damageCost: 12 }] },
      D: { planets: [], lightCost: 12 },
      E: { planets: [] },
      F: { planets: [{ target: "lit", damage: 12 }] },
    },
    pairs: {
      unfavorable: ["AD", "BD", "CD"],
      ordinary: ["BE", "CE"],
      favorable: ["BF", "CF"],
    },
    example: {
      sign: "Sagittarius",
      text: "Your friend has left you a bow just like yours. Outside their empty house the wind has bent the little pear tree to the ground.",
      lines: {
        A: "Hold the tree upright till dawn.",
        B: "Unstring your bow and stake the tree with it.",
        C: "Prop the tree up with your friend’s bow.",
        D: "Still the wind till morning.",
        E: "Leave the bows hanging side by side.",
        F: "Sling your friend’s bow over your shoulder.",
      },
    },
  },
  { // X · Achievement — preserve the ice tree or free the fountain
    house: 10,
    group: "angular",
    sets: [["A", "B", "C"], ["D", "E", "F"]],
    offers: {
      A: { planets: [
        { target: "leader", healthCost: 12, constitution: 12 },
        { target: "unlocked", constitution: 12 },
      ] },
      B: { planets: [{ target: "leader", damage: 12 }] },
      C: { planets: [{ target: "leader", healing: 12 }] },
      D: { planets: [{ target: "leader", constitution: 12 }] },
      E: { planets: [{ target: "leader", healthCost: 12, healing: 12 }, { target: "unlocked", healing: 12 }] },
      F: { planets: [{ target: "leader", healthCost: 12, damage: 12 }, { target: "unlocked", damage: 12 }] },
    },
    pairs: {
      unfavorable: ["AE", "AF"],
      ordinary: ["AD", "BE", "BF", "CE", "CF"],
      favorable: ["BD", "CD"],
    },
    example: {
      sign: "Aquarius",
      text: "The fountain you built has frozen into a single, splendid tree. The neighbors would like a drink.",
      lines: {
        A: "Carry water from the spring until the neighbors join in.",
        B: "Snap off an icicle for each outstretched hand.",
        C: "Warm a frozen leaf between your palms.",
        D: "Wedge the spout open with a twig.",
        E: "Show the neighbors how to thaw the roots by hand.",
        F: "Take the first swing at the trunk and pass the axe.",
      },
    },
  },
  { // V · Creativity — play with the dragon or finish its tail
    house: 5,
    group: "favorable",
    sets: [["A", "B", "C"], ["D", "E", "F"]],
    offers: {
      A: { planets: [{ target: "lit", restore: 12 }] },
      B: { planets: [{ target: "lit", restore: 24 }] },
      C: { planets: [{ target: "lit", restore: 24 }, { target: "lit", restore: 24 }] },
      D: { planets: [{ target: "lit", constitution: 12, healing: 12 }] },
      E: { planets: [{ target: "lit", constitution: 12, damage: 12 }] },
      F: { planets: [{ target: "lit", healing: 12, damage: 12 }] },
    },
    pairs: lessonPairs,
    joy: { planets: [{ target: "lit", fortune: 12 }, { target: "lit", fortune: 12 }] },
    example: {
      sign: "Virgo",
      text: "A child has drawn a dragon on your sleeve in berry juice. You have a needle, plenty of thread and a suggestion for the tail.",
      lines: {
        A: "Let it curl up in your lap.",
        B: "Let it warm you from collar to cuff.",
        C: "Take the child flying on its back.",
        D: "Stitch a long tail that binds up wounds.",
        E: "Give it a thick tail that smashes rocks.",
        F: "Make it pull out thorns and sew up cuts.",
        joy: "Stitch a second dragon on the child’s sleeve.",
      },
    },
  },
  { // II · Livelihood — guard the grain or make do
    house: 2,
    group: "averse",
    sets: [["A", "B", "C"], ["D", "E", "F"]],
    offers: {
      A: { planets: [{ target: "lit", healthCost: 12 }] },
      B: { planets: [{ target: "lit", healthCost: 12, constitution: 24 }] },
      C: { planets: [{ target: "lit", earnedConstitutionCost: 12, restore: 24 }] },
      D: { planets: [], lightCost: 12 },
      E: { planets: [] },
      F: { planets: [{ target: "lit", constitution: 12 }] },
    },
    pairs: {
      unfavorable: ["AD", "BD"],
      ordinary: ["BE", "CE"],
      favorable: ["BF", "CF"],
    },
    example: {
      sign: "Gemini",
      text: "You and your twin have two sacks of grain to last the winter. The mice have found them both.",
      lines: {
        A: "Sit up all night chasing mice.",
        B: "Haul both sacks up into the rafters.",
        C: "Open a sack and bake a loaf for supper.",
        D: "Keep the pantry bright till dawn.",
        E: "Let the mice have their share.",
        F: "Hang one sack from a peg.",
      },
    },
  },
];
