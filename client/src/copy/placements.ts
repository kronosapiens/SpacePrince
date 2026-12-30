import { HOUSE_OFFERS, type HouseOffers } from "@/data/house-offers";
import type { HouseDef } from "@/data/houses";
import { houseForSign, isInSect } from "@/game/chart";
import { IN_SECT_LUCK_BONUS, PLANETS, RULERSHIP, SIGN_ELEMENT, SIGN_MODALITY } from "@/game/data";
import { DIGNITY } from "@/game/house-draw";
import type { Chart, PlanetName, PlanetPlacement, SignName } from "@/game/types";
import { HOUSE_NAMES } from "./interface";

const SIGN_DESCRIPTION: Record<SignName, string> = {
  Aries: "Its courage often shows in being the first to step forward.",
  Taurus: "It takes pleasure in tending familiar things and watching them grow.",
  Gemini: "Its curiosity carries news from one person to another and brings fresh questions back.",
  Cancer: "It makes a place for others by remembering what helps them feel at home.",
  Leo: "It delights in giving something of itself and seeing others light up in return.",
  Virgo: "It notices the small adjustment that would make a task easier for everyone.",
  Libra: "It seeks balance by listening for the voice that has yet to be heard.",
  Scorpio: "It stays with a feeling long enough to discover what lies beneath it.",
  Sagittarius: "It ventures beyond familiar ground in search of a wider view.",
  Capricorn: "It lays the first stone with the weight of the whole house in mind.",
  Aquarius: "It imagines a different way to live together and holds to it even when few agree.",
  Pisces: "It feels its way into another person’s experience through imagination and sympathy.",
};

export function withArticle(planet: PlanetName, article = "the") {
  return planet === "Sun" || planet === "Moon" ? `${article} ${planet}` : planet;
}

export function describeSect(placement: PlanetPlacement, isDiurnal: boolean) {
  const match = isInSect(placement);
  const day = match === isDiurnal;
  const subject = placement.planet === "Mercury"
    ? `As ${day ? "a morning" : "an evening"} star, Mercury`
    : withArticle(placement.planet, "The");
  const effect = match ? `that match adds ${IN_SECT_LUCK_BONUS} Fortune` : "it receives no sect bonus to Fortune";
  return {
    label: match ? "In Sect" : "Out of Sect",
    description: `${subject} belongs to the ${day ? "day" : "night"} sect. In your ${isDiurnal ? "day" : "night"} chart, ${effect}.`,
  };
}

const planetList = new Intl.ListFormat("en");

export function describeSign(sign: SignName, chart?: Chart): string {
  const qualities = `${SIGN_MODALITY[sign]} ${SIGN_ELEMENT[sign]}`;
  const description = `${sign} is a ${qualities} sign ruled by ${withArticle(RULERSHIP[sign])}. ${SIGN_DESCRIPTION[sign]}`;
  if (!chart) return description;
  const planets = PLANETS.filter((planet) => chart.planets[planet].sign === sign);
  if (!planets.length) return description;
  return `${description} Your ${planetList.format(planets)} ${planets.length === 1 ? "is" : "are"} here. Each revealed planet’s dignity helps shape the options you draw in this house.`;
}

const HOUSE_DESCRIPTION = [
  "It begins at your rising sign and describes the way you enter a room.",
  "What do you have on hand, and what will you need to see you through the winter?",
  "A neighbor’s news and a word only you and your sister understand both belong here.",
  "Here you find the home you came from and the one you make for yourself.",
  "It holds the things you make for the sheer pleasure of making them.",
  "It asks who does the daily work of caring for others and what it costs them.",
  "Here you meet another person as an equal and decide what you owe each other.",
  "What passes into your hands when someone is gone, and what comes with it?",
  "A long journey or a course of study may lead you to question an old belief.",
  "It holds the work you become known for and the responsibilities that come with it.",
  "What can you and your friends do together that none of you could do alone?",
  "It includes the solitude you seek and the loneliness you never asked for.",
];

export function describeHouse({ num, gloss, joy }: HouseDef): string {
  const name = HOUSE_NAMES[num - 1]!.toLowerCase();
  const meaning = `The ${name} concerns ${gloss}. ${HOUSE_DESCRIPTION[num - 1]}`;
  if (!joy) return meaning;
  return `${meaning} ${withArticle(joy, "The")} has its Joy here. At full Health, it can offer an additional response.`;
}

function dignityEffect(group: HouseOffers["group"], positive: boolean): string {
  switch (group) {
    case "angular":
      return positive
        ? "this makes options that cost no Health more likely."
        : "this makes options that cost Health more likely.";
    case "favorable":
      return positive
        ? "this makes it more likely that just one of the two options you draw restores Health."
        : "this makes it more likely that both options you draw restore Health or neither does.";
    case "averse":
      return positive
        ? "this makes options that cost nothing more likely."
        : "this makes you more likely to face a loss of Health or Light with nothing in return.";
  }
}

export function describeDignity({ planet, sign, dignity }: PlanetPlacement, chart: Chart): string {
  if (dignity === "Neutral") return "";
  const subject = withArticle(planet, "The");
  const name = withArticle(planet);
  const meaning = {
    Domicile: `${subject} rules ${sign}. At home here, it can act on its own authority.`,
    Exaltation: `${sign} is the sign of ${name}’s exaltation. Here ${name} is welcomed like an honored guest.`,
    Detriment: `${subject} is in detriment in ${sign}, so it must find new ways to express its nature.`,
    Fall: `${subject} is in fall in ${sign}, so its gifts can go unrecognized.`,
  }[dignity];
  const index = houseForSign(chart, sign).num - 1;
  const effect = dignityEffect(HOUSE_OFFERS[index]!.group, DIGNITY[dignity] > 0);
  return `${meaning} In your ${HOUSE_NAMES[index]!.toLowerCase()}, ${effect}`;
}
