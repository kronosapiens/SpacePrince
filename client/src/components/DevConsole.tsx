import { usePrince, usePrinceDispatch, useActiveRun } from "@/state/PrinceStore";
import { remirrorRelational } from "@/state/dev-spawn";
import { unlockedPlanets } from "@/game/unlocks";
import { UNLOCK_THRESHOLDS } from "@/game/data";
import { HOUSES } from "@/data/houses";
import { playUISound } from "@/audio/engine";
import { ChartTuner } from "@/components/ChartTuner";
import { playFocusSound, playHoverSound } from "@/audio/interaction";

/** Dev-only Prince reset, unlock tier, house picker, and tuning. Opened with
 *  `d`; screen-spawning and re-rolling live in DevChrome. */
export function DevConsole({ open, house, onHouse }: {
  open: boolean;
  /** The house every narrative spawn opens in; null rolls one. */
  house: number | null;
  onHouse: (house: number | null) => void;
}) {
  const prince = usePrince();
  const run = useActiveRun();
  const dispatch = usePrinceDispatch();
  const unlocked = prince ? unlockedPlanets(prince.numRelationalEncounters) : [];

  // Set the unlock tier from a planet count (1–7): jump to that planet's
  // Macrobian threshold. A live relational encounter is re-mirrored so the opponent re-fields
  // to the new tier alongside the player (Moon v Moon, 2v2, …).
  const setPlanets = (n: number) => {
    const count = UNLOCK_THRESHOLDS[n - 1] ?? 0;
    dispatch({ kind: "setRelationalEncounters", count });
    if (run?.encounter?.kind === "relational") {
      dispatch({
        kind: "commitRun",
        run: { ...run, encounter: remirrorRelational(run.encounter, count, run.seed) },
      });
    }
  };

  if (!open) return null;

  return (
    <div className="dev-console">
      {prince ? (
        <>
          <button
            type="button"
            className="dev-chrome-button is-danger"
            onPointerEnter={playHoverSound}
            onFocus={playFocusSound}
            onClick={() => {
              playUISound("commit");
              dispatch({ kind: "clear" });
            }}
          >
            Delete Prince
          </button>
          <div className="dev-console-divider" />
          <div className="dev-console-block">
            <div>
              Planets <strong>{unlocked.length} / 7</strong>
            </div>
            <input
              type="range"
              min={1}
              max={7}
              step={1}
              value={Math.min(Math.max(unlocked.length, 1), 7)}
              onPointerEnter={playHoverSound}
              onFocus={playFocusSound}
              onChange={(e) => setPlanets(Number(e.target.value))}
            />
          </div>
        </>
      ) : (
        <div>No Prince — mint one from the Title.</div>
      )}
      <div className="dev-console-divider" />
      <label className="dev-console-block">
        House
        <select
          value={house ?? ""}
          onPointerEnter={playHoverSound}
          onFocus={playFocusSound}
          onChange={(e) => onHouse(e.target.value === "" ? null : Number(e.target.value))}
        >
          <option value="">Any</option>
          {HOUSES.map((h) => <option key={h.num} value={h.num}>{h.num} · {h.name}</option>)}
        </select>
      </label>
      <div className="dev-console-divider" />
      <ChartTuner />
    </div>
  );
}
