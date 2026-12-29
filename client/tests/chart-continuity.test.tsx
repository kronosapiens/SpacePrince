import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getScenario } from "@/data/narrative-scenarios";
import { Chart } from "@/components/Chart";
import * as rng from "@/game/rng";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { eligibleNext } from "@/game/map-gen";
import { beginRun } from "@/game/run";
import { loadPrince, savePrince } from "@/state/prince";
import { loadDevSettings, saveDevSettings } from "@/state/settings";
import { createStubPrince } from "./fixtures";
import { GameTest } from "./game-layout";
import { NEUTRAL, PLANET_DISC, PLANET_PRIMARY } from "@/svg/palette";
import { RESOLVE_ARC_R } from "@/svg/viewbox";
import { TIMINGS } from "@/svg/timings";
import { GUIDE_COPY } from "@/copy/exposition";

vi.hoisted(() => { HTMLCanvasElement.prototype.getContext = () => null; });
vi.mock("@/audio/engine", () => ({
  setTheme: vi.fn(), playUISound: vi.fn(), playStrike: vi.fn(), playCombust: vi.fn(),
}));

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("SVGLineElement", class {});
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function element(selector: string) {
  const found = container.querySelector(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}
function click(selector: string) {
  act(() => element(selector).dispatchEvent(new MouseEvent("click", { bubbles: true })));
}
/** A first encounter of each kind opens its guide by itself a moment after
 *  arriving; close it to play. */
function closeFirstGuide(label: string) {
  act(() => vi.advanceTimersByTime(TIMINGS.arrival.guide));
  expect(document.querySelector(".guide-overlay")?.getAttribute("aria-label")).toBe(label);
  act(() => document.querySelector(".guide-close")!.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(document.querySelector(".guide-overlay")).toBeNull();
}
function playerChart() {
  return element(".chart-layout-chart .chart-svg");
}
function planetPositions() {
  return [...playerChart().querySelectorAll('[data-guide^="planet-self-"]')]
    .map((planet) => planet.closest("g[transform]")!.getAttribute("transform"));
}

describe("shared player chart", () => {
  it("distinguishes Saturn's black disc from a planet that has gone dark", () => {
    const chart = createStubPrince().chart;
    const saturn = '[data-guide="planet-self-saturn"]';
    act(() => root.render(<Chart chart={chart} side="self" />));
    expect(element(saturn).getAttribute("fill")).toBe(PLANET_DISC.Saturn);
    expect(element(saturn).getAttribute("stroke")).toBe(PLANET_PRIMARY.Saturn);
    expect(element(`${saturn} + text`).getAttribute("fill")).toBe(PLANET_PRIMARY.Saturn);
    const rimOpacity = Number(element(saturn).getAttribute("stroke-opacity"));

    const tension = getEffectiveStatsFromPlacement(chart.planets.Saturn).resolve;
    act(() => root.render(<Chart chart={chart} side="self" state={{ Saturn: { tension } }} />));
    expect(element(saturn).getAttribute("fill")).toBe(NEUTRAL.char);
    expect(element(`${saturn} + text`).getAttribute("fill")).toBe(NEUTRAL.mist);
    expect(Number(element(saturn).getAttribute("stroke-opacity"))).toBeLessThan(rimOpacity);
  });

  it("keeps the same wheel through first guides, relational, narrative choices, and both returns to Map", () => {
    vi.spyOn(rng, "randomSeed").mockReturnValue(2);
    const prince = createStubPrince();
    const run = beginRun(42);
    const relationalNode = eligibleNext(run.map.graph, run.map.currentNodeId, run.map.visitedNodeIds)[0]!;
    const narrativeNode = eligibleNext(run.map.graph, relationalNode, [...run.map.visitedNodeIds, relationalNode])[0]!;
    run.map.rolledNodes[relationalNode] = { kind: "relational" };
    run.map.rolledNodes[narrativeNode] = { kind: "narrative" };
    prince.runs = [run];
    savePrince(prince);
    act(() => root.render(<GameTest path="/play" />));

    const chart = playerChart();
    const positions = planetPositions();
    const expectStableChart = () => {
      expect(playerChart()).toBe(chart);
      expect(planetPositions()).toEqual(positions);
    };

    // Travel goes through an open guide.
    click('[aria-label="Study this map"]');
    expect(document.querySelector(".guide-overlay")?.getAttribute("aria-label")).toBe("Choose where to go next");
    click(`[data-guide="node-${relationalNode}"]`);
    click(".map-node-card .ps-action");
    expectStableChart();
    expect(element('[data-guide="chart-other"] .chart-svg')).not.toBe(chart);
    expect(container.querySelectorAll(".chart-svg")).toHaveLength(2);
    closeFirstGuide("Choose a planet to respond");
    click('[data-guide="planet-self-moon"]');
    click('[data-guide="action-testimony"]');
    const relational = loadPrince()!.runs[0]!.encounter;
    expect(relational?.kind).toBe("relational");
    if (relational?.kind !== "relational") throw new Error("Expected relational encounter");
    expect(relational.log).toHaveLength(1);
    expect(relational.log[0]).toMatchObject({ playerPlanet: "Moon", playerValence: "Testimony" });
    expect(relational.resolved).toBe(true);
    expectStableChart();

    act(() => vi.runOnlyPendingTimers());
    expectStableChart();
    click(".relational-continue");
    expect(element(".map-content")).toBeDefined();
    // The map's guide ended when the screen changed; it does not return with the map.
    expect(document.querySelector(".guide-overlay")).toBeNull();
    expect(container.querySelectorAll(".chart-svg")).toHaveLength(1);
    expectStableChart();
    const afterRelational = loadPrince()!;
    expect(afterRelational.runs[0]!.map.outcomes[relationalNode]?.kind).toBe("relational");
    expect(afterRelational.numRelationalEncounters).toBe(prince.numRelationalEncounters + 1);

    saveDevSettings({ ...loadDevSettings(), forceNarrativeHouse: 1 });
    click(`[data-guide="node-${narrativeNode}"]`);
    click(".map-node-card .ps-action");
    expectStableChart();
    closeFirstGuide("Choose a response");
    const scene = loadPrince()!.runs[0]!.encounter;
    if (scene?.kind !== "narrative") throw new Error("Expected narrative encounter");
    expect(element('[data-guide="option-1"]').textContent).toContain(getScenario(scene.scenarioId).lines.A);
    click('[data-guide="option-1"]');
    expect(loadPrince()!.runs[0]!.encounter?.resolved).toBe(false);
    const target = "Mercury";
    expect(scene).not.toHaveProperty("fortunate");
    const startingTension = afterRelational.runs[0]!.state[target].tension;
    click(`[data-guide="planet-self-${target.toLowerCase()}"]`);
    expect(loadPrince()!.runs[0]!.encounter?.resolved).toBe(false);
    click(".narrative-continue");
    const afterNarrative = loadPrince()!.runs[0]!;
    expect(afterNarrative.encounter?.resolved).toBe(true);
    expect(afterNarrative.state[target].tension).toBe(startingTension + 12);
    expect(afterNarrative.gains[target].resolve).toBe(12);
    expect(afterNarrative.light).toBe(afterRelational.runs[0]!.light);
    act(() => vi.advanceTimersByTime(TIMINGS.house.choice));
    expectStableChart();

    expect(element(".map-content")).toBeDefined();
    expect(container.querySelector(".narrative-column")).toBeNull();
    expectStableChart();
    expect(loadPrince()!.runs[0]!.encounter).toBeNull();
    expect(loadPrince()!.numRelationalEncounters).toBe(prince.numRelationalEncounters + 1);
    click(`[data-guide="planet-self-${target.toLowerCase()}"]`);
    const resolve = getEffectiveStatsFromPlacement(prince.chart.planets[target]).resolve;
    expect(element(".ps-health").textContent).toBe(`Health ${resolve - startingTension}`);
    expect(element(".ps-stats").textContent).toContain(`Stamina ${resolve + 12}`);
    expect(container.querySelector(".ps-bonus")).toBeNull();
    expect(container.querySelector(".ps-actions")).toBeNull();
  });

  it("switches Title samples without interpolating planet positions", () => {
    vi.spyOn(Math, "random").mockReturnValueOnce(0.1).mockReturnValue(0.9);
    const frame = vi.spyOn(window, "requestAnimationFrame");
    act(() => root.render(<GameTest />));
    const chart = playerChart();
    const positions = planetPositions();
    frame.mockClear();

    act(() => vi.advanceTimersByTime(3000));

    expect(playerChart()).toBe(chart);
    expect(planetPositions()).not.toEqual(positions);
    expect(frame).not.toHaveBeenCalled();
  });
});

describe("map guide", () => {
  it("turns to the pinned card's page and back", () => {
    const prince = createStubPrince();
    const run = beginRun(42);
    const node = eligibleNext(run.map.graph, run.map.currentNodeId, run.map.visitedNodeIds)[0]!;
    run.map.rolledNodes[node] = { kind: "narrative" };
    prince.runs = [run];
    savePrince(prince);
    act(() => root.render(<GameTest path="/play" />));

    const noteLabels = () => [...document.querySelectorAll(".guide-notes .guide-note-label")].map((el) => el.textContent);
    const nodePage = [GUIDE_COPY.map.node.here.label, GUIDE_COPY.map.node.reachable.label];
    click('[aria-label="Study this map"]');
    expect(noteLabels()).toEqual(nodePage);
    click(`[data-guide="node-${node}"]`);
    expect(noteLabels()).toEqual([GUIDE_COPY.map.card.kind.label]);
    click(`[data-guide="node-${node}"]`);
    expect(noteLabels()).toEqual(nodePage);
  });
});

describe("Resolve arcs", () => {
  it("uses two degrees per point for capacity, remaining Resolve, and projections", () => {
    const chart = createStubPrince().chart;
    chart.planets.Moon.base.resolve = 180;
    chart.planets.Moon.buffs.resolve = 0;
    const arc = '[data-guide="arc-self-moon"]';
    act(() => root.render(<Chart chart={chart} side="self"
      projection={{ deltas: { Moon: { delta: 180, polarity: "Affliction" } } }} />));

    // Full capacity, remaining Resolve, and a lethal preview all fill the circle.
    expect(container.querySelectorAll(`${arc} > circle`)).toHaveLength(2);
    expect(element(`${arc} .arc-diff circle`)).toBeDefined();
    expect(element(arc).querySelector("path")).toBeNull();

    act(() => root.render(<Chart chart={chart} side="self"
      state={{ Moon: { tension: 90 } }}
      projection={{ deltas: { Moon: { delta: 45, polarity: "Affliction" } } }} />));

    // 90 remaining points sweep a semicircle from noon to the combustion anchor.
    const coordinates = (selector: string) => element(selector).getAttribute("d")!
      .match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi)!.map(Number);
    const remaining = coordinates(`${arc} > path`);
    expect(remaining[0]).toBeCloseTo(0);
    expect(remaining[1]).toBeCloseTo(-RESOLVE_ARC_R);
    expect(remaining[7]).toBeCloseTo(0);
    expect(remaining[8]).toBeCloseTo(RESOLVE_ARC_R);

    // A 45-point preview covers the first quarter-circle of that remaining span.
    const projected = coordinates(`${arc} .arc-diff path`);
    expect(projected[0]).toBeCloseTo(0);
    expect(projected[1]).toBeCloseTo(-RESOLVE_ARC_R);
    expect(projected[7]).toBeCloseTo(-RESOLVE_ARC_R);
    expect(projected[8]).toBeCloseTo(0);
  });
});
