import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GameTest } from "./game-layout";
import { useInfoCards } from "@/state/InfoCardContext";
import { loadPrince, savePrince } from "@/state/prince";
import { beginRelationalEncounter, beginNarrativeEncounter, encounterRuler } from "@/game/encounter";
import { beginRun, isOver } from "@/game/run";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { TIMINGS } from "@/svg/timings";
import { playUISound } from "@/audio/engine";
import { createStubPrince } from "./fixtures";
import { GUIDE_COPY } from "@/copy/guide";

vi.hoisted(() => { HTMLCanvasElement.prototype.getContext = () => null; });
vi.mock("@/audio/engine", () => ({ setTheme: vi.fn(), playCombust: vi.fn(), playStrike: vi.fn(), playUISound: vi.fn() }));
vi.mock("@/screens/MapScreen", () => ({ MapScreen: () => <div data-screen="map" /> }));
vi.mock("@/components/InfoCardHost", () => ({
  InfoCardHost: () => {
    const { current } = useInfoCards();
    return current ? <div data-card>{current.kind === "planet-intro" ? current.planet : current.runId}</div> : null;
  },
}));

let root: Root | null;
let container: HTMLDivElement;
beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("SVGLineElement", class {});
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root?.unmount());
  container.remove();
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
});

function relational(turns = 1, count = 64) {
  const prince = createStubPrince({ numRelationalEncounters: count });
  const run = beginRun(42);
  const encounter = beginRelationalEncounter({ run, opponentSeed: 99, lifetimeRelationalEncounterCount: count });
  encounter.sequence = Array.from({ length: turns }, () => "Moon");
  encounter.opponentActions = Array.from({ length: turns }, () => "Testimony");
  run.encounter = encounter;
  // Past the first map, so the encounter's guide doesn't open by itself.
  run.mapsCompleted = 1;
  prince.runs = [run];
  return { prince, run, encounter };
}
function lastPlanet(count: number) {
  const { prince, run, encounter } = relational(1, count);
  for (const planet of encounter.roster) {
    run.state[planet].tension = getEffectiveStatsFromPlacement(prince.chart.planets[planet]).resolve;
  }
  run.state.Moon.tension -= 1;
  run.light = 96;
  encounter.opponentActions[0] = "Affliction";
  return prince;
}
function mount(prince: ReturnType<typeof createStubPrince>) {
  savePrince(prince);
  act(() => root!.render(<GameTest path="/play" />));
  click(document.querySelector(".chorus-continue")!);
}
const get = (selector: string) => {
  const el = container.querySelector(selector);
  if (!el) throw new Error(`Missing ${selector}`);
  return el;
};
// One state per turn dot: filled for a turn taken, ringed for the turn being
// answered, faint for one to come.
const dots = () => [...container.querySelectorAll(".turn-dot")].map((dot) =>
  dot.classList.contains("is-taken") ? "filled" : dot.classList.contains("is-current") ? "ringed" : "faint");
const { planet: planetPage, verb: verbPage } = GUIDE_COPY.encounter;
// The page's notes: the encounter's overview box is not one of them.
const noteLabels = () =>
  [...document.querySelectorAll(".guide-note:not(.guide-overview) .guide-note-label")].map((el) => el.textContent);
const click = (el: Element) => act(() => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
const advanceTime = (ms: number) => act(() => vi.advanceTimersByTime(ms));
function commit(verb = "Damage") {
  click(get('[data-guide="planet-self-moon"]'));
  const action = Array.from(container.querySelectorAll(".ps-action")).find(el => el.textContent?.startsWith(verb))!;
  click(action);
}
function settle() {
  let steps = 0;
  while (!container.querySelector(".relational-continue") && steps++ < 200) {
    expect(container.querySelector(".relational")).not.toBeNull();
    expect(container.querySelector("[data-screen]")).toBeNull();
    act(() => vi.advanceTimersToNextTimer());
  }
  expect(container.querySelector(".relational-continue")).not.toBeNull();
}

describe("encounter advancement", () => {
  it("lets a newly unlocked planet rescue the run after the last planet goes dark", () => {
    mount(lastPlanet(31));
    commit();
    settle();
    expect(dots()).toEqual(["filled"]);
    expect(loadPrince()!.numRelationalEncounters).toBe(31);
    expect(container.querySelector("[data-card]")).toBeNull();
    advanceTime(TIMINGS.arrival.guide);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    click(get(".relational-continue"));

    const after = loadPrince()!;
    expect(after.numRelationalEncounters).toBe(32);
    expect(after.runs[0]!.encounter).toBeNull();
    expect(after.runs[0]!.light).toBe(96);
    expect(after.runs[0]!.state.Saturn.tension).toBe(0);
    expect(isOver(after.runs[0]!, after.chart, after.numRelationalEncounters)).toBe(false);
    expect(container.querySelector('[data-screen="map"]')).not.toBeNull();
    advanceTime(TIMINGS.arrival.card);
    expect(get("[data-card]").textContent).toBe("Saturn");
    advanceTime(5000);
    expect(loadPrince()!.numRelationalEncounters).toBe(32);
  });

  it("clears a fatal turn only once and queues the run's star", () => {
    mount(lastPlanet(64));
    commit();
    settle();
    expect(container.querySelector(".ps-action")).toBeNull();
    const leave = get(".relational-continue");
    act(() => {
      leave.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      leave.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    const after = loadPrince()!;
    expect(after.numRelationalEncounters).toBe(65);
    expect(after.runs[0]!.encounter).toBeNull();
    expect(after.runs[0]!.light).toBe(96);
    expect(isOver(after.runs[0]!, after.chart, after.numRelationalEncounters)).toBe(true);
    expect(container.querySelector('[data-screen="map"]')).not.toBeNull();
    expect(container.querySelector("[data-card]")).toBeNull();
    advanceTime(TIMINGS.arrival.card);
    expect(get("[data-card]").textContent).toBe(after.runs[0]!.id);
    advanceTime(5000);
    expect(loadPrince()!.numRelationalEncounters).toBe(65);
  });

  it("opens a first encounter's guide a moment after the chorus", () => {
    const { prince, run } = relational(2);
    run.mapsCompleted = 0;
    mount(prince);
    const guide = () => document.querySelector(".guide-overlay");
    advanceTime(TIMINGS.arrival.guide - 1);
    expect(guide()).toBeNull();
    advanceTime(1);
    expect(guide()!.getAttribute("aria-label")).toBe("Choose a planet to respond");
  });

  it("sounds selection and commitment separately, and leaves repeated selection silent", () => {
    const { prince } = relational(2);
    mount(prince);
    vi.mocked(playUISound).mockClear();
    const planet = get('[data-guide="planet-self-moon"]');
    click(planet);
    expect(vi.mocked(playUISound).mock.calls).toEqual([["select"]]);
    click(planet);
    expect(vi.mocked(playUISound).mock.calls).toEqual([["select"]]);
    const action = get('[data-guide="action-testimony"]');
    click(action);
    expect(vi.mocked(playUISound).mock.calls).toEqual([["select"], ["commit"]]);
  });

  it("waits after playback until Continue, ignoring the background and the charts, then leaves once", () => {
    const { prince } = relational();
    mount(prince);
    commit("Heal");
    const committed = loadPrince()!;
    const encounter = committed.runs[0]!.encounter!;
    expect(encounter.resolved).toBe(true);
    expect(encounter.kind === "relational" && encounter.log[0]!.propagation.length).toBeGreaterThan(0);
    expect(container.querySelector(".relational-continue")).toBeNull();
    click(get(".relational"));
    click(get('[data-guide="planet-self-moon"]'));
    expect(container.querySelector(".relational-continue")).toBeNull();
    settle();
    expect(document.activeElement).toBe(get(".relational-continue"));
    expect(dots()).toEqual(["filled"]);
    advanceTime(60_000);
    click(get(".relational"));
    click(get('[data-guide="planet-self-moon"]'));
    click(get('[data-guide="chart-other"]'));
    expect(container.querySelector('[data-screen="map"]')).toBeNull();
    expect(loadPrince()!.runs[0]!.encounter).not.toBeNull();
    vi.mocked(playUISound).mockClear();
    const leave = get(".relational-continue");
    act(() => {
      leave.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      leave.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    });
    expect(vi.mocked(playUISound).mock.calls).toEqual([["select"]]);
    expect(container.querySelector('[data-screen="map"]')).not.toBeNull();
    expect(loadPrince()!.runs[0]!.encounter).toBeNull();
    expect(loadPrince()!.runs[0]!.light).toBe(committed.runs[0]!.light);
    expect(loadPrince()!.numRelationalEncounters).toBe(65);
  });

  it("follows a turn with the guide open, then leaves a finished encounter without it", () => {
    const { prince, encounter } = relational();
    mount(prince);
    click(get('[aria-label="Study this encounter"]'));
    expect(noteLabels()).toEqual([planetPage.moveEase.label, planetPage.choose.label]);
    click(get('[data-guide="planet-self-moon"]'));
    // The planet's panel mounts a render after the page that names it.
    advanceTime(20);
    expect(noteLabels()).toEqual([verbPage.actions.label, verbPage.aspects.label, verbPage.ruler.label]);
    // The ruling planet's note ends on what its rule asks for this turn.
    const rulerNote = [...document.querySelectorAll(".guide-note")]
      .find((note) => note.querySelector(".guide-note-label")?.textContent === verbPage.ruler.label)!;
    expect(rulerNote.textContent).toContain(verbPage.rulerTurn[encounterRuler(encounter)].split("{")[0]);
    click(Array.from(container.querySelectorAll(".ps-action")).find(el => el.textContent?.startsWith("Damage"))!);
    expect(loadPrince()!.runs[0]!.encounter?.resolved).toBe(true);
    expect(document.querySelector(".guide-overlay")).toBeNull();
    settle();
    expect(container.querySelector('[aria-label="Study this encounter"]')).toBeNull();
    click(get(".relational-continue"));
    expect(container.querySelector('[data-screen="map"]')).not.toBeNull();
  });

  it("leaves the note on the lines out when their acting planet has none", () => {
    const { prince, encounter } = relational();
    encounter.roster = ["Moon"];
    mount(prince);
    click(get('[aria-label="Study this encounter"]'));
    click(get('[data-guide="planet-self-moon"]'));
    advanceTime(20);
    expect(noteLabels()).toEqual([verbPage.actions.label, verbPage.ruler.label]);
  });

  it("keeps an encounter open between turns", () => {
    const { prince } = relational(2);
    mount(prince);
    commit();
    act(() => vi.runAllTimers());
    expect(loadPrince()!.runs[0]!.encounter?.resolved).toBe(false);
    expect(container.querySelector(".relational")).not.toBeNull();
    expect(container.querySelector(".relational-continue")).toBeNull();
    expect(loadPrince()!.runs[0]!.encounter).toMatchObject({ turnIndex: 1 });
    expect(dots()).toEqual(["filled", "ringed"]);
    expect(loadPrince()!.numRelationalEncounters).toBe(64);
  });

  it("leaves a restored resolved encounter on Continue without replaying or paying again", () => {
    const { prince, run, encounter } = relational();
    encounter.resolved = true;
    encounter.turnIndex = 1;
    run.light = 96;
    mount(prince);
    // The frame that settles focus after the chorus leaves Continue holding it.
    advanceTime(100);
    expect(document.activeElement).toBe(get(".relational-continue"));
    click(get(".relational-continue"));
    expect(container.querySelector('[data-screen="map"]')).not.toBeNull();
    expect(loadPrince()!.runs[0]!.light).toBe(96);
    expect(loadPrince()!.numRelationalEncounters).toBe(65);
  });

  it("guides the teacher and student separately in the Third House", () => {
    const prince = createStubPrince({ seed: 760 });
    const run = beginRun(42);
    run.encounter = beginNarrativeEncounter({ run, house: 3, scenarioId: "house-03-leo" });
    run.mapsCompleted = 1;
    prince.runs = [run];
    mount(prince);
    vi.spyOn(get('[data-guide="wheel-self"]'), "getBoundingClientRect").mockReturnValue(new DOMRect(60, 128, 644, 644));
    click(get('[aria-label="Study this scene"]'));
    const hint = () => document.querySelector(".guide-overview .guide-note-label")?.textContent;
    click(get('[data-guide="option-1"]'));
    expect(hint()).toBe(GUIDE_COPY.narrative.communication.first.label);
    click(get('[data-guide="planet-self-mercury"]'));
    expect(hint()).toBe(GUIDE_COPY.narrative.communication.second.label);
    click(get('[data-guide="planet-self-mars"]'));
    click(get(".narrative-continue"));
    expect(loadPrince()!.runs[0]!.encounter?.resolved).toBe(true);
    expect(document.querySelector(".guide-overlay")).toBeNull();
    expect(container.querySelector('[aria-label="Study this scene"]')).toBeNull();
  });

  it("guides the Seventh House in order and returns to the map after one Continue", () => {
    const prince = createStubPrince({ seed: 760 });
    const run = beginRun(42);
    run.encounter = beginNarrativeEncounter({ run, house: 7, scenarioId: "house-07-taurus" });
    prince.runs = [run];
    mount(prince);
    // The overview sits between the chart and the scene. jsdom has no layout.
    vi.spyOn(get('[data-guide="wheel-self"]'), "getBoundingClientRect").mockReturnValue(new DOMRect(60, 128, 644, 644));
    advanceTime(TIMINGS.arrival.guide);
    const guide = GUIDE_COPY.narrative;
    const hint = () => document.querySelector(".guide-overview .guide-note-label")?.textContent;
    expect(hint()).toBe(guide.exchange.label);
    click(get('[data-guide="option-2"]'));
    expect(hint()).toBe(guide.relationships.first.label);
    expect(document.querySelectorAll(".guide-ring")).toHaveLength(7);
    click(get('[data-guide="planet-self-mercury"]'));
    expect(hint()).toBe(guide.relationships.second.label);
    expect(document.querySelectorAll(".guide-ring")).toHaveLength(6);
    expect(get(".narrative-continue").hasAttribute("disabled")).toBe(true);
    click(get('[data-guide="planet-self-sun"]'));
    expect(hint()).toBe(guide.ready.label);
    expect(loadPrince()!.runs[0]!.encounter?.resolved).toBe(false);
    click(get(".narrative-continue"));
    expect(document.querySelector(".guide-overlay")).toBeNull();
    advanceTime(TIMINGS.house.choice);
    expect(container.querySelector('[data-screen="map"]')).not.toBeNull();
    expect(loadPrince()!.runs[0]).toMatchObject({
      encounter: null,
      gains: { Mercury: { testimony: 12 }, Sun: { affliction: 12 } },
      state: { Mercury: { tension: 12 }, Sun: { tension: 12 } },
    });
  });

  it("keeps the scene until Leave resolves, without counting a relational encounter", () => {
    const prince = createStubPrince({ numRelationalEncounters: 31 });
    const run = beginRun(42);
    run.encounter = beginNarrativeEncounter({ run, house: 5, scenarioId: "house-05-scorpio" });
    run.mapsCompleted = 1;
    prince.runs = [run];
    mount(prince);
    const scene = get(".narrative-body p").textContent;
    click(get('[data-guide="option-4"]'));
    click(get(".narrative-continue"));
    expect(loadPrince()!.runs[0]!.encounter?.resolved).toBe(true);
    expect(get(".narrative-body p").textContent).toBe(scene);
    expect(get('[data-guide="option-4"]').classList.contains("is-selected")).toBe(true);
    advanceTime(TIMINGS.house.choice - 1);
    expect(container.querySelector(".narrative-continue")).toBeNull();
    expect(container.querySelector('[data-screen="map"]')).toBeNull();
    advanceTime(1);
    expect(container.querySelector('[data-screen="map"]')).not.toBeNull();
    expect(loadPrince()!.runs[0]!.encounter).toBeNull();
    expect(loadPrince()!.runs[0]!.light).toBe(0);
    expect(loadPrince()!.numRelationalEncounters).toBe(31);
    expect(container.querySelector("[data-card]")).toBeNull();
  });
});
