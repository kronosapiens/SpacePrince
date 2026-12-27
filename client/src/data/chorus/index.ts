import sun from "./sun.yaml";
import moon from "./moon.yaml";
import mercury from "./mercury.yaml";
import venus from "./venus.yaml";
import mars from "./mars.yaml";
import jupiter from "./jupiter.yaml";
import saturn from "./saturn.yaml";
import { houseRuler } from "@/game/chart";
import { encounterRuler } from "@/game/encounter";
import { pickWeighted } from "@/game/rng";
import type { Chart, EncounterState, PlanetName } from "@/game/types";

export interface ChorusPassage {
  text: string;
  author: string;
  source: string;
  translation?: string;
  source_url: string;
}

export const CHORUS: Record<PlanetName, ChorusPassage[]> = {
  Sun: sun, Moon: moon, Mercury: mercury, Venus: venus, Mars: mars, Jupiter: jupiter, Saturn: saturn,
};

export function chorusRuler(encounter: EncounterState, chart: Chart): PlanetName {
  return encounter.kind === "relational" ? encounterRuler(encounter) : houseRuler(chart, encounter.house);
}

/** Uniform independent selection; repeated passages are allowed. */
export function selectChorusPassage(planet: PlanetName, rng: () => number = Math.random): ChorusPassage {
  return pickWeighted(CHORUS[planet], rng);
}

type Work = Pick<ChorusPassage, "source" | "source_url" | "translation">;

/** The chorus corpus by author, in name order; a work quoted more than once
 *  is listed once. */
export const CITATIONS: { author: string; works: Work[] }[] = (() => {
  const byAuthor = new Map<string, Map<string, Work>>();
  for (const passage of Object.values(CHORUS).flat()) {
    const works = byAuthor.get(passage.author) ?? new Map<string, Work>();
    byAuthor.set(passage.author, works);
    const key = `${passage.source}|${passage.translation}`;
    if (!works.has(key)) works.set(key, passage);
  }
  return [...byAuthor]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([author, works]) => ({
      author,
      works: [...works.values()].sort((a, b) => a.source.localeCompare(b.source, undefined, { numeric: true })),
    }));
})();
