import { evaluateAchievements, progressionMarks } from "@/game/achievements";
import type { Prince, Run } from "@/game/types";

/**
 * The single store: a Prince owns its runs (STATE.md). Run mutations land on the
 * tail run (`commitRun`); a new run is appended (`startRun`). Impure work
 * (RNG, time) happens in `store-actions.ts` thunks that pre-compute the next
 * run and dispatch the resolved state here.
 */
export type PrinceAction =
  | { kind: "mint"; prince: Prince }
  | { kind: "clear" }
  | { kind: "setRelationalEncounters"; count: number }
  | { kind: "incrementRelationalEncounters" }
  | { kind: "startRun"; run: Run }
  | { kind: "commitRun"; run: Run }
  | { kind: "dismissAchievements" };

export function princeReducer(state: Prince | null, action: PrinceAction): Prince | null {
  switch (action.kind) {
    case "mint":
      return action.prince;
    case "clear":
      return null;
  }
  if (!state) return state;
  const before = state.runs.at(-1);
  switch (action.kind) {
    case "setRelationalEncounters":
    case "incrementRelationalEncounters": {
      const count = action.kind === "setRelationalEncounters" ? Math.max(0, action.count) : state.numRelationalEncounters + 1;
      const prince = { ...state, numRelationalEncounters: count };
      if (!before) return { ...prince, achievements: prince.achievements | progressionMarks(count, 0) };
      return commitRun(prince, before, before);
    }
    case "startRun":
      return { ...state, achievements: state.achievements | progressionMarks(state.numRelationalEncounters, 0), runs: [...state.runs, action.run] };
    case "commitRun":
      return before ? commitRun(state, before, action.run) : state;
    case "dismissAchievements":
      if (!before?.pendingAchievements) return state;
      return { ...state, runs: [...state.runs.slice(0, -1), { ...before, pendingAchievements: undefined }] };
  }
}

function commitRun(prince: Prince, before: Run, next: Run): Prince {
  const { achievements, run } = evaluateAchievements(prince, before, next);
  return { ...prince, achievements, runs: [...prince.runs.slice(0, -1), run] };
}
