import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { DRAFT_HOUSES, ROUTES } from "@/routes";
import { usePrince, usePrinceDispatch, useActiveRun } from "@/state/PrinceStore";
import { useInfoCards } from "@/state/InfoCardContext";
import { isOver } from "@/game/run";
import { spawn, type SpawnKind } from "@/state/dev-spawn";
import { DevConsole } from "@/components/DevConsole";
import gridStyles from "@/style/dev-grid.css?raw";
import type { Prince, Run } from "@/game/types";
import { playUISound } from "@/audio/engine";
import { playFocusSound, playHoverSound } from "@/audio/interaction";

type Surface = "title" | "index" | "gallery" | "token" | "mint" | "map" | "relational" | "narrative" | "end";

interface Page {
  label: string;
  kind: "title" | "gallery" | "mint" | SpawnKind;
}

// Title and Gallery are plain navigation; Mint clears to chart creation;
// the other pages spawn a fresh game on /play (see dev-spawn).
const PAGES: Page[] = [
  { label: "Title", kind: "title" },
  { label: "Mint", kind: "mint" },
  { label: "Map", kind: "map" },
  { label: "Relational encounter", kind: "relational" },
  { label: "Narrative encounter", kind: "narrative" },
  { label: "Finished Map", kind: "end" },
  { label: "Gallery", kind: "gallery" },
];

/** `q` presses the screen's own control: the `?` that opens its guide, or the
 *  guide's close once it is open. A screen showing neither ignores it. */
function toggleGuide() {
  document.querySelector<HTMLButtonElement>(".guide-close, .screen-help-button")?.click();
}

/** Dev chrome: five keys, and a small legend for
 *  them in the lower-left whose words are buttons too. `d` opens the console,
 *  `r` re-rolls the current surface — spawning a fresh real game there — and
 *  `p` lists the surfaces, where a digit picks one; `g` outlines layout boxes;
 *  `q` opens and closes the screen's guide.
 *  The play surfaces all live at /play,
 *  so the current surface is read from state, not the URL. */
export function DevChrome() {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = usePrinceDispatch();
  const prince = usePrince();
  const run = useActiveRun();
  const { enqueueCard } = useInfoCards();
  const [pagesOpen, setPagesOpen] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [gridOn, setGridOn] = useState(false);
  // The console's house picker: every narrative spawn opens in this house.
  const [house, setHouse] = useState<number | null>(null);

  useEffect(() => {
    setPagesOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    document.documentElement.classList.toggle("dev-grid", gridOn);
    return () => document.documentElement.classList.remove("dev-grid");
  }, [gridOn]);

  // Carry the current unlock tier across re-rolls so you can pin it and spin.
  const tier = prince?.numRelationalEncounters;
  const surface = currentSurface(location.pathname, prince, run);

  // The title's Prince can also be re-rolled while staying on the title.
  const regenKind: SpawnKind | null =
    surface === "map" || surface === "relational" || surface === "narrative" || surface === "end"
      ? surface
      : surface === "title" && prince ? "map" : null;

  // A finished run's spawn queues the card its star arrives on, so the run's end replays.
  const mintSpawn = (kind: SpawnKind, pinned = house) => {
    const spawned = spawn(kind, { tier, house: pinned, draftHouses: DRAFT_HOUSES });
    dispatch({ kind: "mint", prince: spawned });
    if (kind === "end") enqueueCard({ kind: "prince", runId: spawned.runs.at(-1)!.id });
  };

  const launch = (kind: SpawnKind, pinned = house) => {
    mintSpawn(kind, pinned);
    navigate(ROUTES.play);
  };

  const pickHouse = (next: number | null) => {
    setHouse(next);
    if (!next) return;
    playUISound("commit");
    launch("narrative", next);
  };

  const go = (page: Page) => {
    setPagesOpen(false);
    if ((page.kind === "title" || page.kind === "gallery") && surface === page.kind) return;
    const navigationOnly = page.kind === "title" || page.kind === "gallery";
    playUISound(navigationOnly ? "select" : "commit");
    if (page.kind === "title" || page.kind === "gallery") navigate(ROUTES[page.kind]);
    else if (page.kind === "mint") {
      dispatch({ kind: "clear" }); // no active run → PlaySurface shows mint
      navigate(ROUTES.play);
    } else launch(page.kind);
  };

  const regenerate = () => {
    if (!regenKind) return;
    playUISound("commit");
    mintSpawn(regenKind);
  };

  // The list and the console share the corner, so opening one shuts the other.
  const togglePages = () => {
    playUISound(pagesOpen ? "dismiss" : "select");
    setConsoleOpen(false);
    setPagesOpen((v) => !v);
  };
  const toggleConsole = () => {
    playUISound(consoleOpen ? "dismiss" : "select");
    setPagesOpen(false);
    setConsoleOpen((v) => !v);
  };
  const toggleGrid = () => {
    playUISound("select");
    setGridOn((v) => !v);
  };

  // The key handler reads the latest state and actions through a ref, so it
  // is bound once rather than on every render.
  const latest = useRef({ pagesOpen, go, regenerate, togglePages, toggleConsole, toggleGrid });
  latest.current = { pagesOpen, go, regenerate, togglePages, toggleConsole, toggleGrid };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      // Typing — the city picker, the console's own fields — is not a shortcut.
      if ((event.target as Element | null)?.closest?.("input, textarea, select, [contenteditable]")) return;
      const { pagesOpen, go, regenerate, togglePages, toggleConsole, toggleGrid } = latest.current;
      if (event.key === "d") toggleConsole();
      else if (event.key === "r") regenerate();
      else if (event.key === "p") togglePages();
      else if (event.key.toLowerCase() === "g") toggleGrid();
      else if (event.key === "q") toggleGuide();
      else if (event.key === "Escape" && pagesOpen) togglePages();
      else if (pagesOpen && /^[1-7]$/.test(event.key)) {
        const page = PAGES[Number(event.key) - 1];
        if (page) go(page);
      }
    };
    // Modals stop bubbling shortcuts; the Prince preview also permits re-rolls.
    const captureShortcut = (event: KeyboardEvent) =>
      event.key.toLowerCase() === "g" ||
      (event.key === "r" && !!(event.target as Element | null)?.closest?.(".prince-modal"));
    const onPreviewKeyDown = (event: KeyboardEvent) => {
      if (captureShortcut(event)) onKeyDown(event);
    };
    const onOtherKeyDown = (event: KeyboardEvent) => {
      if (!captureShortcut(event)) onKeyDown(event);
    };
    window.addEventListener("keydown", onPreviewKeyDown, true);
    window.addEventListener("keydown", onOtherKeyDown);
    return () => {
      window.removeEventListener("keydown", onPreviewKeyDown, true);
      window.removeEventListener("keydown", onOtherKeyDown);
    };
  }, []);

  return (
    <>
      {gridOn && <style>{gridStyles}</style>}
      <div className="dev-keys" aria-label="Dev shortcuts">
        <button type="button" onClick={toggleConsole} onPointerEnter={playHoverSound} onFocus={playFocusSound} aria-expanded={consoleOpen}>
          <kbd>d</kbd>dev
        </button>
        <span aria-hidden>·</span>
        <button type="button" onClick={regenerate} onPointerEnter={playHoverSound} onFocus={playFocusSound} disabled={!regenKind}>
          <kbd>r</kbd>regenerate
        </button>
        <span aria-hidden>·</span>
        <button type="button" onClick={togglePages} onPointerEnter={playHoverSound} onFocus={playFocusSound} aria-expanded={pagesOpen}>
          <kbd>p</kbd>page
        </button>
        <span aria-hidden>·</span>
        <button type="button" onClick={toggleGrid} onPointerEnter={playHoverSound} onFocus={playFocusSound} aria-pressed={gridOn}>
          <kbd>g</kbd>grid
        </button>
        <span aria-hidden>·</span>
        <button type="button" onClick={toggleGuide} onPointerEnter={playHoverSound} onFocus={playFocusSound}>
          <kbd>q</kbd>help
        </button>
      </div>
      {pagesOpen && (
        <ul className="dev-pages" role="menu">
          {PAGES.map((p, i) => (
            <li key={p.label} role="menuitem">
              <button
                type="button"
                className={`dev-page${SURFACE_LABEL[surface] === p.label ? " is-current" : ""}`}
                onClick={() => go(p)}
                onPointerEnter={playHoverSound}
                onFocus={playFocusSound}
              >
                <kbd>{i + 1}</kbd>{p.label}
              </button>
            </li>
          ))}
        </ul>
      )}
      <DevConsole open={consoleOpen} house={house} onHouse={pickHouse} />
    </>
  );
}

const SURFACE_LABEL: Record<Surface, string> = {
  title: "Title",
  index: "Index",
  gallery: "Gallery",
  token: "Token",
  mint: "Mint",
  map: "Map",
  relational: "Relational encounter",
  narrative: "Narrative encounter",
  end: "Finished Map",
};

/** Which surface is showing, distinguishing finished maps for dev re-rolls. */
function currentSurface(pathname: string, prince: Prince | null, run: Run | null): Surface {
  if (pathname === ROUTES.index) return "index";
  if (pathname === ROUTES.gallery) return "gallery";
  if (pathname === ROUTES.token) return "token";
  if (pathname !== ROUTES.play) return "title";
  if (!prince || !run) return "mint";
  if (run.encounter) return run.encounter.kind === "narrative" ? "narrative" : "relational";
  if (isOver(run, prince.chart, prince.numRelationalEncounters)) return "end";
  return "map";
}
