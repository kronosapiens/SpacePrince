import { GameTest } from "./game-layout";
import { act, StrictMode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { loadPrince, savePrince } from "@/state/prince";
import { beginRun, FIRST_MAP_SEED, MAPS_PER_RUN } from "@/game/run";
import { beginRelationalEncounter } from "@/game/encounter";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { eligibleNext, TERMINAL_NODE_ID } from "@/game/map-gen";
import { PLANET_GLYPH } from "@/svg/glyphs";
import { MARK, achievementBit } from "@/data/achievements";
import { PLANETS } from "@/game/data";
import { createStubPrince } from "./fixtures";
import type { Prince } from "@/game/types";
import { PRIMER_FRAMING } from "@/copy/flavor";
import { playStar, playUISound, setTheme } from "@/audio/engine";
import { downloadPrince } from "@/svg/download-prince";
import { TIMINGS } from "@/svg/timings";

vi.hoisted(() => { HTMLCanvasElement.prototype.getContext = () => null; });
vi.mock("@/audio/engine", () => ({ setTheme: vi.fn(), playUISound: vi.fn(), playStar: vi.fn() }));
vi.mock("@/components/AudioControls", () => ({ AudioControls: () => null }));
vi.mock("@/svg/download-prince", () => ({ downloadPrince: vi.fn(async () => {}) }));

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("SVGLineElement", class {});
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  localStorage.clear();
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function mount(screen: "title" | "map") {
  const prince = createStubPrince();
  const run = beginRun(42);
  run.state.Moon.tension = getEffectiveStatsFromPlacement(prince.chart.planets.Moon).resolve;
  prince.runs = [run];
  savePrince(prince);
  act(() => root.render(<GameTest path={screen === "title" ? "/" : "/play"} />));
  return prince;
}

function element(selector: string) {
  const found = container.querySelector(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}
function click(target: Element) {
  act(() => target.dispatchEvent(new MouseEvent("click", { bubbles: true })));
}

function inspectChart() {
  click(element('[aria-label="Open settings"]'));
  click([...document.querySelectorAll(".settings-menu-button")].find((button) => button.textContent === "Inspect Chart")!);
  return document.querySelector(".prince-modal")!;
}

function input(selector: string, value: string) {
  act(() => {
    const control = element(selector) as HTMLInputElement;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(control, value);
    control.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

function atCrossing(mapsCompleted: number) {
  const prince = createStubPrince();
  const run = beginRun(42);
  run.mapsCompleted = mapsCompleted;
  prince.achievements |= achievementBit(MARK.firstSteps);
  run.map.currentNodeId = TERMINAL_NODE_ID;
  run.map.visitedNodeIds.push(TERMINAL_NODE_ID);
  prince.runs = [run];
  return { prince, run };
}

function play(prince: Prince) {
  savePrince(prince);
  act(() => root.render(<GameTest path="/play" />));
}

function planetPositions() {
  return [...container.querySelectorAll('.chart-svg text')]
    .filter((text) => Object.values(PLANET_GLYPH).includes(text.textContent ?? ""))
    .map((planet) => planet.closest("g[transform]")!.getAttribute("transform"));
}

describe("entry screens", () => {
  it("holds travel until a planet introduction earned on the way opens, a moment after the map", () => {
    const prince = createStubPrince({ numRelationalEncounters: 0 });
    const run = beginRun(42);
    run.encounter = { ...beginRelationalEncounter({ run, opponentSeed: 99, lifetimeRelationalEncounterCount: 0 }), resolved: true, turnIndex: 1 };
    // Past the first map, so no first-visit guide opens.
    run.mapsCompleted = 1;
    prince.runs = [run];
    savePrince(prince);
    act(() => root.render(<GameTest path="/play" />));
    click(element(".relational-continue"));
    expect(loadPrince()!.runs[0]!.encounter).toBeNull();
    const next = eligibleNext(run.map.graph, run.map.currentNodeId, run.map.visitedNodeIds)[0]!;
    const node = `[data-guide="node-${next}"]`;
    expect(element(node).closest('[role="button"]')).toBeNull();
    click(element(node));
    expect(loadPrince()!.runs[0]!.map.currentNodeId).toBe(run.map.currentNodeId);
    act(() => vi.advanceTimersByTime(TIMINGS.arrival.card - 1));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(document.querySelector('[role="dialog"]')!.getAttribute("aria-label")).toBe("Mercury revealed");
    click(document.querySelector(".info-card-close")!);
    click(element(node));
    expect(loadPrince()!.runs[0]!.map.currentNodeId).toBe(next);
  });

  it("keeps one chart through a live casting preview, the ceremony, and entry to Map", () => {
    act(() => root.render(<GameTest />));
    const chart = element(".chart-svg");
    const samplePositions = planetPositions();
    click(element(".begin-btn"));
    act(() => vi.advanceTimersByTime(TIMINGS.mint.titleFade));
    expect(element(".chart-svg")).toBe(chart);
    expect(planetPositions()).toEqual(samplePositions);
    click(element(".begin-btn"));
    act(() => vi.advanceTimersByTime(TIMINGS.mint.framingFade));

    expect((element('[type="date"]') as HTMLInputElement).value).toBe("2000-01-01");
    expect((element('[type="time"]') as HTMLInputElement).value).toBe("00:00");
    expect(element(".city-input").getAttribute("placeholder")).toBe("Los Angeles, CA · United States");
    expect((element(".mint-submit") as HTMLButtonElement).disabled).toBe(false);
    click(element(".city-compass"));
    input('[placeholder="Lat"]', "4071");
    input('[placeholder="Lon"]', "-7401");
    expect(container.querySelectorAll('[data-guide^="planet-self-"]')).toHaveLength(0);
    const initialPositions = planetPositions();
    expect(initialPositions).toHaveLength(7);
    expect(initialPositions).not.toEqual(samplePositions);
    expect(loadPrince()).toBeNull();
    input('[type="date"]', "2001-01-01");
    const previewPositions = planetPositions();
    expect(previewPositions).not.toEqual(initialPositions);
    input('[type="date"]', "");
    expect(planetPositions()).toEqual(previewPositions);
    expect((element(".mint-submit") as HTMLButtonElement).disabled).toBe(true);
    input('[type="date"]', "2001-01-01");

    click(element(".mint-submit"));
    expect(planetPositions()).toEqual(previewPositions);
    for (let i = 0; i < 7; i++) {
      act(() => vi.advanceTimersByTime(TIMINGS.mint.revealInterval));
      expect(container.querySelectorAll('[data-guide^="planet-self-"]')).toHaveLength(i + 1);
      expect(element(".chart-svg")).toBe(chart);
    }
    act(() => vi.advanceTimersByTime(TIMINGS.mint.revealInterval - 1));
    expect(container.querySelectorAll('[data-guide^="planet-self-"]')).toHaveLength(7);
    act(() => vi.advanceTimersByTime(1));
    expect(container.querySelectorAll('[data-guide^="planet-self-"]')).toHaveLength(0);
    expect(container.querySelector(".planet-band.is-on")).toBeNull();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    act(() => vi.advanceTimersByTime(TIMINGS.mint.dimmed));
    expect(document.querySelector('[role="dialog"]')!.getAttribute("aria-label")).toBe("Moon revealed");
    expect(container.querySelector(".begin-btn")).toBeNull();
    click(document.querySelector(".info-card-close")!);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(container.querySelectorAll('[data-guide^="planet-self-"]')).toHaveLength(1);
    expect(container.querySelector('[data-guide="planet-self-moon"]')).not.toBeNull();
    expect(container.querySelector(".planet-band.is-on")).toBeNull();
    expect(loadPrince()).toBeNull();
    const settledPositions = planetPositions();
    click(element(".begin-btn"));
    expect(element(".map-screen .chart-svg")).toBe(chart);
    expect(planetPositions()).toEqual(settledPositions);
    const minted = loadPrince()!;
    expect(minted.position).toMatchObject({ lat: 40.71, lon: -74.01 });
    expect(minted.runs).toHaveLength(1);
    const first = minted.runs[0]!;
    expect(first.map.seed).toBe(FIRST_MAP_SEED);
    expect(first.state).toEqual(beginRun(first.seed).state);
    expect(first.state.Moon.tension).toBe(0);
    // A new Prince's first map opens its guide by itself, a moment after arriving.
    expect(document.querySelector(".guide-overlay")).toBeNull();
    act(() => vi.advanceTimersByTime(TIMINGS.arrival.guide));
    expect(document.querySelector(".guide-overlay")!.getAttribute("aria-label")).toBe("Choose where to go next");
    click(document.querySelector(".guide-close")!);
    expect(document.querySelector(".guide-overlay")).toBeNull();
    click(element('[role="button"][aria-label="Moon"]'));
    expect(element(".ps-name").textContent).toContain("MOON");
  });

  it("keeps the saved chart and an open inspection when continuing from Title to Map", () => {
    mount("title");
    const chart = element(".chart-svg");
    click(element('[role="button"][aria-label="Moon"]'));
    click(element(".begin-btn"));
    act(() => vi.advanceTimersByTime(TIMINGS.mint.titleFade));
    expect(element(".map-screen .chart-svg")).toBe(chart);
    expect(element(".ps-name").textContent).toContain("MOON");
  });

  it("offers Continue and shows only past stars while a planet reveal is pending", () => {
    const prince = createStubPrince({ numRelationalEncounters: 31 });
    const run = beginRun(42);
    run.mapsCompleted = 1;
    const encounter = beginRelationalEncounter({ run, opponentSeed: 99, lifetimeRelationalEncounterCount: prince.numRelationalEncounters });
    run.encounter = { ...encounter, resolved: true, turnIndex: 1 };
    for (const planet of encounter.roster) {
      run.state[planet].tension = getEffectiveStatsFromPlacement(prince.chart.planets[planet]).resolve;
    }
    prince.runs = [{ ...beginRun(41), mapsCompleted: MAPS_PER_RUN }, run];
    savePrince(prince);
    act(() => root.render(<GameTest />));

    const card = inspectChart();
    expect(card.querySelectorAll('[aria-label="Past journeys"] > g')).toHaveLength(1);
    click(card.querySelector(".info-card-close")!);
    expect(element(".begin-btn").textContent).toBe("Continue");
    click(element(".begin-btn"));
    act(() => vi.advanceTimersByTime(TIMINGS.mint.titleFade));
    click(element(".relational-continue"));
    const resumed = loadPrince()!;
    expect(resumed.runs.at(-1)).toMatchObject({ id: run.id, encounter: null });
    expect(resumed.numRelationalEncounters).toBe(32);
  });

  it("selects Main on Title and keeps that selection through Prince creation", () => {
    act(() => root.render(<GameTest />));
    expect(vi.mocked(setTheme).mock.calls).toEqual([["Main"]]);
    click(element(".begin-btn"));
    act(() => vi.advanceTimersByTime(500));
    const framing = element(".mint-framing");
    expect(framing.querySelectorAll("p").length).toBe(PRIMER_FRAMING.length);
    const firstBold = PRIMER_FRAMING.join(" ").match(/\*\*(.+?)\*\*/)?.[1];
    expect(framing.querySelector("strong")?.textContent).toBe(firstBold);
    expect(framing.textContent).not.toContain("**");
    expect(vi.mocked(setTheme).mock.calls).toEqual([["Main"], ["Main"]]);
  });

  it("keeps the returning player's chart and current health on Title instead of cycling samples", () => {
    const prince = mount("title");
    expect(element(".title .chart-svg").getAttribute("aria-label")).toBe("Stub natal chart");
    expect(element(".begin-btn").textContent).toBe("Continue");
    act(() => vi.advanceTimersByTime(6000));
    expect(element(".title .chart-svg").getAttribute("aria-label")).toBe("Stub natal chart");
    click(element('[role="button"][aria-label="Moon"]'));
    expect(element(".ps-health").textContent).toBe("Health 0");
    const moon = getEffectiveStatsFromPlacement(prince.chart.planets.Moon);
    expect([...container.querySelectorAll(".ps-stats .ps-value")].map(el => el.textContent)).toEqual([
      `Healing ${moon.testimony}`, `Damage ${moon.affliction}`, `Stamina ${moon.resolve}`, `Fortune ${moon.luck}`,
    ]);
    expect(loadPrince()).toEqual(prince);
  });

  it("inspects knocked-out planets safely and enters a route on its first click", () => {
    const prince = mount("map");
    act(() => element('[role="button"][aria-label="Moon"]').dispatchEvent(
      new KeyboardEvent("keydown", { key: " ", bubbles: true }),
    ));
    expect(element(".ps-name").textContent).toContain("MOON");
    expect(container.querySelector('[role="dialog"]')).toBeNull();
    const health = element(".ps-health").textContent;
    click(element('[aria-label="Study Moon"]'));
    expect(element(".ps-health").textContent).toBe(health);
    click(element('[role="button"][aria-label="Mercury"]'));
    expect(element(".ps-name").textContent).toContain("MERCURY");
    expect(element('[aria-label="Study Mercury"]').getAttribute("aria-expanded")).toBe("true");
    expect(loadPrince()).toEqual(prince);

    const map = prince.runs[0]!.map;
    const next = eligibleNext(map.graph, map.currentNodeId, map.visitedNodeIds)[0]!;
    vi.mocked(playUISound).mockClear();
    click(element(`[data-guide="node-${next}"]`));
    expect(vi.mocked(playUISound).mock.calls).toEqual([["commit"]]);
    const run = loadPrince()!.runs[0]!;
    expect(run.map.currentNodeId).toBe(next);
    expect(run.encounter).not.toBeNull();
  });

  it("returns from a combusted run to the title and waits for Begin to start the next run", () => {
    const prince = createStubPrince();
    const run = beginRun(42);
    for (const planet of PLANETS) {
      run.state[planet].tension = getEffectiveStatsFromPlacement(prince.chart.planets[planet]).resolve;
    }
    run.light = 96;
    const next = eligibleNext(run.map.graph, run.map.currentNodeId, run.map.visitedNodeIds)[0]!;
    prince.runs = [run];
    savePrince(prince);
    act(() => root.render(<GameTest path="/play" />));

    expect(element(".map-screen .chart-svg").getAttribute("aria-label")).toBe("Stub natal chart");
    expect(element(".begin-btn").textContent).toBe("Title Screen");
    const map = element('[data-guide="map"]');
    expect(map.querySelector('[role="button"]')).toBeNull();
    expect(map.querySelector(".invite-ring")).toBeNull();
    const node = element(`[data-guide="node-${next}"]`);
    click(node);
    expect(loadPrince()).toEqual(prince);
    click(element('[role="button"][aria-label="Moon"]'));
    expect(element(".ps-health").textContent).toBe("Health 0");

    vi.mocked(playUISound).mockClear();
    click(element(".begin-btn"));
    expect(vi.mocked(playUISound).mock.calls).toEqual([["select"]]);
    expect(element(".title-content .begin-btn").textContent).toBe("Begin");
    expect(loadPrince()).toEqual(prince);

    click(element(".begin-btn"));
    act(() => vi.advanceTimersByTime(TIMINGS.mint.titleFade));
    const restarted = loadPrince()!;
    expect({ ...restarted, runs: prince.runs }).toEqual(prince);
    expect(restarted.runs).toHaveLength(2);
    expect(restarted.runs[0]).toEqual(run);
    const fresh = restarted.runs[1]!;
    expect(fresh.map.seed).not.toBe(FIRST_MAP_SEED);
    expect(fresh.state).toEqual(beginRun(fresh.seed).state);
    expect(fresh.state.Moon.tension).toBe(0);
    expect(restarted.runs[1]!.light).toBe(0);
    expect(container.querySelector(".begin-btn")).toBeNull();
    expect(element(".map-index-v").textContent).toBe("I");
    expect(element('[data-guide="map"]').querySelector('[role="button"]')).not.toBeNull();
  });

  it("inscribes all new marks on one card on return, without another star or a replay after dismissal", () => {
    const { prince, run } = atCrossing(0);
    run.pendingAchievements = achievementBit(MARK.firstSteps) | achievementBit(MARK.treeOfLife);
    prince.achievements |= run.pendingAchievements;
    play(prince);
    act(() => vi.advanceTimersByTime(TIMINGS.arrival.card));
    expect(document.querySelector(".prince-modal")).toBeNull();
    click(element(".begin-btn"));
    act(() => vi.advanceTimersByTime(TIMINGS.crossing.close));
    act(() => vi.advanceTimersByTime(TIMINGS.arrival.card));
    expect(document.querySelectorAll(".prince-modal")).toHaveLength(1);
    expect(document.querySelectorAll(".mark-arrive")).toHaveLength(2);
    expect(document.querySelectorAll(".mark-arrive[role=button]")).toHaveLength(2);
    expect(document.querySelector(".run-star-arrive")).toBeNull();
    act(() => vi.advanceTimersByTime(TIMINGS.runEnd.starDelay));
    expect(playStar).not.toHaveBeenCalled();
    click(document.querySelector(".info-card-close")!);
    expect(loadPrince()!.runs[0]!.pendingAchievements).toBeFalsy();
    act(() => vi.advanceTimersByTime(60_000));
    expect(document.querySelector(".prince-modal")).toBeNull();
  });

  it("allows a final Crossing with nothing to release and shows the star once even without new marks", () => {
    const { prince, run } = atCrossing(MAPS_PER_RUN - 1);
    prince.achievements |= achievementBit(MARK.farShore) | achievementBit(MARK.shepherd);
    savePrince(prince);
    // Effects run twice here, as in development.
    act(() => root.render(<StrictMode><GameTest path="/play" /></StrictMode>));

    act(() => vi.advanceTimersByTime(60_000));
    expect(loadPrince()).toEqual(prince);
    expect(element(".option:disabled").textContent).toContain("Release all");
    click(element(".begin-btn"));
    act(() => vi.advanceTimersByTime(TIMINGS.crossing.close));
    const completed = loadPrince()!;
    expect(completed.runs[0]).toMatchObject({
      ...run, mapsCompleted: MAPS_PER_RUN, completedAt: Math.floor(Date.now() / 1000),
    });
    expect(completed.runs[0]!.pendingAchievements).toBeFalsy();
    expect(element(".map-index-v").textContent).toBe("VII");
    expect(container.querySelector(".begin-btn")).toBeNull();
    act(() => vi.advanceTimersByTime(TIMINGS.arrival.card - 1));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(document.querySelector('[role="dialog"]')!.classList).toContain("prince-modal");
    expect(container.querySelector(".begin-btn")).toBeNull();
    click(document.querySelector(".info-card-close")!);
    expect(element(".begin-btn").textContent).toBe("Title Screen");
    expect(document.activeElement).toBe(element(".begin-btn"));
    act(() => vi.advanceTimersByTime(60_000));
    expect(document.querySelector('[role="dialog"]')).toBeNull();

    act(() => root.unmount());
    root = createRoot(container);
    act(() => root.render(<GameTest path="/play" />));
    expect(loadPrince()).toEqual({ ...completed, runs: [{ ...completed.runs[0], pendingAchievements: undefined }] });
    expect(element(".map-index-v").textContent).toBe("VII");
    expect(element(".begin-btn").textContent).toBe("Title Screen");
    act(() => vi.advanceTimersByTime(60_000));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it("scores Release all once and offers the artwork on arrival and on inspection", () => {
    const { prince, run } = atCrossing(MAPS_PER_RUN - 1);
    run.light = 12;
    run.gains.Moon.affliction = 12;
    play(prince);
    expect(element(".begin-btn:disabled").textContent).toBe("Continue");
    click(element(".option"));
    expect(element(".light-readout").textContent).toBe("Light24");
    expect(loadPrince()).toEqual(prince);
    click(element(".begin-btn"));
    act(() => vi.advanceTimersByTime(TIMINGS.crossing.close));
    expect(loadPrince()!.runs[0]).toMatchObject({
      mapsCompleted: MAPS_PER_RUN, light: 24, gains: { Moon: { affliction: 0 } },
    });
    act(() => vi.advanceTimersByTime(TIMINGS.arrival.card));
    const card = document.querySelector(".prince-modal")!;
    expect(card.querySelectorAll(".run-star-arrive .run-star-ring")).toHaveLength(1);
    expect(card.querySelector('.mark-arrive[aria-label="The Far Shore"]')).not.toBeNull();
    expect(card.querySelector('[aria-label="Past journeys"] [role="button"]')!.getAttribute("aria-label")).toContain("24 Light");
    expect(card.textContent).not.toContain("Light24");
    const artwork = card.querySelector(".prince-artwork");
    click(card.querySelector('button[aria-label="Download chart as SVG"]')!);
    click(card.querySelector('button[aria-label="Download chart as PNG"]')!);
    expect(vi.mocked(downloadPrince).mock.calls).toEqual([[artwork, "svg"], [artwork, "png"]]);
    act(() => vi.advanceTimersByTime(TIMINGS.runEnd.starDelay - 1));
    expect(playStar).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(playStar).toHaveBeenCalledTimes(1);

    click(document.querySelector(".info-card-close")!);
    const inspected = inspectChart();
    expect(inspected.querySelectorAll('[aria-label="Past journeys"] > g')).toHaveLength(1);
    expect(inspected.querySelector(".run-star-arrive, .run-star-ring")).toBeNull();
    expect([...inspected.querySelectorAll(".prince-download")].map((button) => button.textContent)).toEqual(["svg", "png"]);
  });

  it("saves arrival at The Crossing and carries only confirmed trades onto the next map", () => {
    const prince = createStubPrince({ numRelationalEncounters: 4 });
    const run = beginRun(42, FIRST_MAP_SEED);
    run.light = 36;
    run.gains.Moon.affliction = 12;
    run.state.Moon.tension = 18;
    run.map.currentNodeId = "6C";
    run.map.visitedNodeIds.push("2C", "3C", "5C", "6C");
    prince.runs = [run];
    play(prince);
    const chart = element(".chart-svg");
    click(element('[aria-label="The Crossing"]'));
    expect(element(".chart-svg")).toBe(chart);
    expect(element(".crossing-heading h1").textContent).toBe("The Crossing");
    expect(container.querySelector(".map-index-v")).toBeNull();
    const arrival = loadPrince()!;
    expect(arrival.runs[0]).toMatchObject({
      map: { currentNodeId: TERMINAL_NODE_ID }, encounter: null, light: 36, mapsCompleted: 0, state: run.state,
    });
    const trade = () => {
      click(element('.option:has([title="Damage"])'));
      click(element('.option:has([title="Health"])'));
      expect(element(".light-readout").textContent).toBe("Light0");
      expect(loadPrince()).toEqual(arrival);
    };
    trade();
    act(() => root.unmount());
    root = createRoot(container);
    act(() => root.render(<GameTest path="/play" />));
    expect(element(".light-readout").textContent).toBe("Light36");
    expect(element(".crossing-reset:disabled")).toBeDefined();
    trade();
    click(element(".begin-btn"));
    act(() => vi.advanceTimersByTime(TIMINGS.crossing.close));
    expect(loadPrince()).toMatchObject({
      numRelationalEncounters: prince.numRelationalEncounters,
      runs: [{ mapsCompleted: 1, light: 0, gains: { Moon: { affliction: 0 } }, state: { Moon: { tension: 0 } } }],
    });
    expect(element(".map-index-v").textContent).toBe("II");
  });

  it("crosses once without trading, keeping planets at zero Health and allowing immediate travel", () => {
    const { prince, run } = atCrossing(0);
    const health = getEffectiveStatsFromPlacement(prince.chart.planets.Moon).resolve;
    run.state.Moon.tension = health;
    run.gains.Moon.luck = 120;
    play(prince);
    vi.mocked(playUISound).mockClear();
    click(element(".begin-btn"));
    click(element(".begin-btn"));
    expect(vi.mocked(playUISound).mock.calls).toEqual([["commit"]]);
    expect(element(".crossing-content").classList).toContain("anim-crossing-close");
    act(() => vi.advanceTimersByTime(TIMINGS.crossing.close - 1));
    expect(loadPrince()).toEqual(prince);
    expect(element(".begin-btn:disabled")).toBeDefined();

    act(() => vi.advanceTimersByTime(1));
    const crossed = loadPrince()!.runs[0]!;
    expect(crossed.mapsCompleted).toBe(1);
    expect(crossed.completedAt).toBeUndefined();
    expect(crossed.map.id).not.toBe(run.map.id);
    expect(crossed.state).toEqual(run.state);
    expect(element(".map-index-v").textContent).toBe("II");
    expect(element(".map-content").classList).toContain("anim-crossing-arrive");
    expect(container.querySelector(".begin-btn")).toBeNull();
    expect(element('[data-guide="map"]').querySelector('[role="button"]')).not.toBeNull();
    act(() => vi.advanceTimersByTime(60_000));
    expect(loadPrince()!.runs[0]).toEqual(crossed);
    click(element('[data-guide="planet-self-moon"]'));
    expect(element(".ps-health").textContent).toBe("Health 0");
    expect(element(".ps-stats").textContent).toContain(`Stamina ${health}`);
  });

  it("shows the run's Light on the map", () => {
    const prince = createStubPrince();
    const run = beginRun(42);
    run.light = 96;
    prince.runs = [run];
    play(prince);
    expect(element(".map-screen .light-readout").textContent).toBe("Light96");
  });
});
