import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from "react";
import { princeReducer, type PrinceAction } from "./prince-reducer";
import { clearPrince, loadPrince, savePrince } from "./prince";
import { runChart } from "@/game/chart";
import type { Chart, Prince, Run } from "@/game/types";

const PrinceContext = createContext<Prince | null>(null);
const PrinceDispatchContext = createContext<Dispatch<PrinceAction> | null>(null);

export function PrinceStoreProvider({ children }: { children: ReactNode }) {
  const [prince, dispatch] = useReducer(princeReducer, undefined, () => loadPrince());

  useEffect(() => {
    if (prince) savePrince(prince);
    else clearPrince();
  }, [prince]);

  return (
    <PrinceContext.Provider value={prince}>
      <PrinceDispatchContext.Provider value={dispatch}>
        {children}
      </PrinceDispatchContext.Provider>
    </PrinceContext.Provider>
  );
}

export function usePrince(): Prince | null {
  return useContext(PrinceContext);
}

export function usePrinceDispatch(): Dispatch<PrinceAction> {
  const dispatch = useContext(PrinceDispatchContext);
  if (!dispatch) {
    throw new Error("usePrinceDispatch must be used within PrinceStoreProvider");
  }
  return dispatch;
}

/** The active (tail) run, or null if the Prince has none yet. Callers check
 *  `isOver(run, prince.chart, prince.numRelationalEncounters)` to tell an in-progress
 *  run from a just-finished one. */
export function useActiveRun(): Run | null {
  const prince = usePrince();
  return prince?.runs.at(-1) ?? null;
}

/** The player's chart including run gains and the current encounter's Fortune. */
export function useRunChart(): Chart | null {
  const chart = usePrince()?.chart;
  const run = useActiveRun();
  const fortunate = run?.encounter?.kind === "relational" ? run.encounter.fortunate : undefined;
  return useMemo(
    () => (chart && run ? runChart(chart, run) : chart ?? null),
    [chart, run?.gains, fortunate],
  );
}
