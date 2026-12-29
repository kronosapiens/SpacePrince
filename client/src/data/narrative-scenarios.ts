import { SIGNS } from "@/game/data";
import type { SignName } from "@/game/types";
import type { SceneText } from "./narrative/shared";
import { HOUSE_01_SCENES } from "./narrative/house-01";
import { HOUSE_02_SCENES } from "./narrative/house-02";
import { HOUSE_03_SCENES } from "./narrative/house-03";
import { HOUSE_04_SCENES } from "./narrative/house-04";
import { HOUSE_05_SCENES } from "./narrative/house-05";
import { HOUSE_06_SCENES } from "./narrative/house-06";
import { HOUSE_07_SCENES } from "./narrative/house-07";
import { HOUSE_08_SCENES } from "./narrative/house-08";
import { HOUSE_09_SCENES } from "./narrative/house-09";
import { HOUSE_10_SCENES } from "./narrative/house-10";
import { HOUSE_11_SCENES } from "./narrative/house-11";
import { HOUSE_12_SCENES } from "./narrative/house-12";

const HOUSE_SCENES = [
  HOUSE_01_SCENES, HOUSE_02_SCENES, HOUSE_03_SCENES, HOUSE_04_SCENES,
  HOUSE_05_SCENES, HOUSE_06_SCENES, HOUSE_07_SCENES, HOUSE_08_SCENES,
  HOUSE_09_SCENES, HOUSE_10_SCENES, HOUSE_11_SCENES, HOUSE_12_SCENES,
];

export interface NarrativeScenario extends SceneText {
  scenarioId: string;
  house: number;
  sign: SignName;
}

// Keep the original ID for the first scene so saved visits still open it.
const sceneId = (house: number, sign: SignName, index: number) =>
  `house-${String(house).padStart(2, "0")}-${sign.toLowerCase()}${index ? `-${index + 1}` : ""}`;

export const NARRATIVE_SCENARIOS: NarrativeScenario[] = HOUSE_SCENES.flatMap((scenes, i) =>
  SIGNS.flatMap((sign) => scenes[sign].map((scene, index) => ({
    scenarioId: sceneId(i + 1, sign, index), house: i + 1, sign, ...scene,
  }))),
);

const SCENARIOS_BY_ID = new Map(NARRATIVE_SCENARIOS.map((scenario) => [scenario.scenarioId, scenario]));

export function getScenario(scenarioId: string): NarrativeScenario {
  const scenario = SCENARIOS_BY_ID.get(scenarioId);
  if (!scenario) throw new Error(`No scenario ${scenarioId}`);
  return scenario;
}

export function pickScenario(house: number, sign: SignName, rng: () => number): NarrativeScenario {
  const count = HOUSE_SCENES[house - 1]![sign].length;
  return getScenario(sceneId(house, sign, Math.floor(rng() * count)));
}
