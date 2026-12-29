import type { SignName } from "@/game/types";
import type { Response } from "../house-offers";

export interface SceneText {
  text: string;
  lines: Record<Response, string> & { joy?: string };
}

export type HouseScenes = Record<SignName, [SceneText, SceneText, SceneText]>;
