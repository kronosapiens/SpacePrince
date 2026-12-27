import type { SignName } from "@/game/types";
import type { Response } from "./index";
import { HOUSE_01_SCENES } from "./house-01";
import { HOUSE_02_SCENES } from "./house-02";
import { HOUSE_03_SCENES } from "./house-03";
import { HOUSE_04_SCENES } from "./house-04";
import { HOUSE_05_SCENES } from "./house-05";
import { HOUSE_06_SCENES } from "./house-06";
import { HOUSE_07_SCENES } from "./house-07";
import { HOUSE_08_SCENES } from "./house-08";
import { HOUSE_09_SCENES } from "./house-09";
import { HOUSE_10_SCENES } from "./house-10";
import { HOUSE_11_SCENES } from "./house-11";
import { HOUSE_12_SCENES } from "./house-12";

export type DraftScenes = Record<SignName, {
  text: string;
  lines: Record<Response, string> & { joy?: string };
}>;

export const DRAFT_SCENES = [
  HOUSE_01_SCENES, HOUSE_02_SCENES, HOUSE_03_SCENES, HOUSE_04_SCENES,
  HOUSE_05_SCENES, HOUSE_06_SCENES, HOUSE_07_SCENES, HOUSE_08_SCENES,
  HOUSE_09_SCENES, HOUSE_10_SCENES, HOUSE_11_SCENES, HOUSE_12_SCENES,
];
