import type { SignName } from "@/game/types";

/** One setting and a line per training offer, keyed by option id.
 *  The screen supplies Leave in every house. */
export interface SceneText { text: string; lines: Record<string, string> }
export type HouseScenes = Record<SignName, SceneText>;
