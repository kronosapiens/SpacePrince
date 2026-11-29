import { CHORUS, type ChorusPassage } from "./chorus";

/** Credits copy — the works the chorus quotes, opened from About. */
export const CREDITS = {
  title: "Credits",
  intro: "The passages that open each encounter are quoted from these works.",
  translatedBy: (translator: string) => `translated by ${translator}`,
};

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
