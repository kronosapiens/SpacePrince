import { describe, expect, it } from "vitest";
import { GUIDE_COPY } from "@/copy/guide";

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
});
