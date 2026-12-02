import type { SignName } from "@/game/types";

/** One house–sign scene: its setting and one line for each option in the
 *  house's row (`HOUSE_OPTIONS`), keyed by option id. Text only. */
export interface SceneText { text: string; lines: Record<string, string> }
export type HouseScenes = Record<SignName, SceneText>;
