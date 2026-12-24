import { eligibleNext, TERMINAL_NODE_ID } from "@/game/map-gen";
import type { MapGraph } from "@/game/types";

export const ROUTES = ["rush", "explore"] as const;
export type Route = typeof ROUTES[number];

// Each of the 32 layer patterns determines its edges. Reuse paths across starts and strategies.
const cache = new Map<string, Record<Route, string[]>>();

/** One entry per optimal path. A node with twice as many continuations is twice as likely. */
export function routeChoices(graph: MapGraph, visited: string[]): Record<Route, string[]> {
  const key = graph.pattern.join("") + ":" + visited.join(",");
  const cached = cache.get(key);
  if (cached) return cached;

  const paths: string[][] = [];
  function visit(path: string[]) {
    const node = path.at(-1)!;
    if (node === TERMINAL_NODE_ID) paths.push(path);
    else for (const next of eligibleNext(graph, node, path)) visit([...path, next]);
  }
  visit(visited);
  const lengths = paths.map((path) => path.length);
  const choices = (length: number) => paths.filter((p) => p.length === length).map((p) => p[visited.length]!);
  const result = { rush: choices(Math.min(...lengths)), explore: choices(Math.max(...lengths)) };
  cache.set(key, result);
  return result;
}
