import { describe, expect, it } from "vitest";
import { GUIDE_COPY } from "@/copy/exposition";

const WORD_LIMIT = 30;

/** Every note under `node`, with its word count, label included. */
function notes(node: object, path: string[] = []): { note: string; words: number }[] {
  if ("label" in node && "body" in node) {
    return [{ note: path.join("."), words: `${node.label} ${node.body}`.trim().split(/\s+/).length }];
  }
  return Object.entries(node).flatMap(([key, value]) =>
    typeof value === "object" ? notes(value, [...path, key]) : []);
}

describe("guide copy", () => {
  it("keeps every note within the word limit", () => {
    expect(notes(GUIDE_COPY).length).toBeGreaterThan(0);
    expect(notes(GUIDE_COPY).filter((note) => note.words > WORD_LIMIT)).toEqual([]);
  });

  it("keeps the ruling planet's note within the limit with each ruler's sentence", () => {
    const { ruler, rulerTurn } = GUIDE_COPY.encounter.verb;
    const over = Object.entries(rulerTurn)
      .map(([planet, sentence]) => ({
        planet,
        words: `${ruler.label} ${ruler.body} ${sentence}`.trim().split(/\s+/).length,
      }))
      .filter((note) => note.words > WORD_LIMIT);
    expect(over).toEqual([]);
  });
});
