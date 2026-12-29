import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ActivePlanetTint } from "@/components/ActivePlanetTint";
import { MapDiagram } from "@/components/MapDiagram";
import { MAP_COPY } from "@/copy/interface";
import { GameTest } from "./game-layout";
import { ActivePlanetProvider } from "@/state/ActivePlanetContext";
import { loadPrince, savePrince } from "@/state/prince";
import { playUISound } from "@/audio/engine";
import { buildMapGraph, eligibleNext, TERMINAL_NODE_ID } from "@/game/map-gen";
import { beginRun } from "@/game/run";
import { TIMINGS } from "@/svg/timings";
import { NEUTRAL, PLANET_PRIMARY } from "@/svg/palette";
import { createStubPrince } from "./fixtures";

vi.hoisted(() => { HTMLCanvasElement.prototype.getContext = () => null; });
vi.mock("@/audio/engine", () => ({ setTheme: vi.fn(), playUISound: vi.fn() }));

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers();
  localStorage.clear();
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
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
});

function get(selector: string) {
  const element = document.querySelector(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}
function click(selector: string) {
  act(() => get(selector).dispatchEvent(new MouseEvent("click", { bubbles: true })));
}
function press(selector: string, key: string, repeat = false) {
  const event = new KeyboardEvent("keydown", { key, repeat, bubbles: true, cancelable: true });
  act(() => get(selector).dispatchEvent(event));
  expect(event.defaultPrevented).toBe(true);
}
function setup() {
  const prince = createStubPrince({ seed: 23 }); // Aquarius rising
  const run = beginRun(42);
  prince.runs = [run];
  savePrince(prince);
  const next = eligibleNext(run.map.graph, run.map.currentNodeId, run.map.visitedNodeIds)[0]!;
  return { prince, chart: prince.chart, map: run.map, next, node: `[data-guide="node-${next}"]` };
}
const cues = () => vi.mocked(playUISound).mock.calls.map(([cue]) => cue);

describe("map feedback", () => {
  it("shows dark marks on Bone until a visit reveals the ruler's colour and house numeral", () => {
    const { prince, chart, map } = setup();
    map.graph = buildMapGraph(42, { forced: [2, 1, 1, 1, 1] });
    // Older saves can already carry identities for the road ahead.
    map.rolledNodes["2L"] = { kind: "narrative", house: 6 };
    map.rolledNodes["2R"] = { kind: "relational", opponentSeed: 99, ruler: "Mars" };
    const left = '[data-guide="node-2L"]';
    const right = '[data-guide="node-2R"]';
    function houseCircles() {
      return get(`${left} + g`).querySelectorAll("circle");
    }
    function innerRadius(circle: SVGCircleElement) {
      const offset = Math.hypot(Number(circle.getAttribute("cx")), Number(circle.getAttribute("cy")));
      return Number(circle.getAttribute("r")) - offset;
    }
    function expectCoin(selector: string, color: string) {
      const face = get(selector);
      expect(face.getAttribute("fill")).toBe(color);
      expect(face.getAttribute("stroke")).toBe(color);
      const marks = get(`${selector} + g`);
      expect(marks.getAttribute("stroke")).toBe(NEUTRAL.void);
      expect(marks.getAttribute("fill")).toBe("none");
    }
    act(() => root.render(<MapDiagram map={map} chart={chart} onEnterNode={vi.fn()} />));
    for (const [selector, kind] of [[left, "narrative"], [right, "relational"]] as const) {
      expectCoin(selector, NEUTRAL.bone);
      const control = get(selector).closest('[role="button"]')!;
      expect(control.getAttribute("aria-label")).toBe(MAP_COPY.kind[kind]);
      act(() => control.dispatchEvent(new FocusEvent("focusin", { bubbles: true })));
      expect(get(".map-node-card").textContent).toBe(MAP_COPY.kind[kind]);
    }
    expect(houseCircles()).toHaveLength(6);
    for (const circle of houseCircles()) expect(innerRadius(circle)).toBeCloseTo(0);
    expect(get(left).parentElement!.querySelector("text")).toBeNull();
    map.currentNodeId = "2L";
    map.visitedNodeIds.push("2R", "2L");
    savePrince(prince);
    act(() => root.render(
      <ActivePlanetProvider><ActivePlanetTint /><GameTest path="/play" /></ActivePlanetProvider>
    ));
    expectCoin(left, PLANET_PRIMARY.Moon);
    expect(houseCircles()).toHaveLength(6);
    for (const circle of houseCircles()) expect(innerRadius(circle)).toBeGreaterThan(0);
    expect(get(left).parentElement!.querySelector("text")?.textContent).toBe("VI");
    expect(container.querySelector<HTMLElement>(".tint-overlay")!.style.getPropertyValue("--tint-color")).toBe(PLANET_PRIMARY.Moon);
    expectCoin(right, PLANET_PRIMARY.Mars);
  });

  it.each(["new", "legacy"])("previews and enters The Crossing on a %s map", (version) => {
    const { map, chart } = setup();
    // With no intermediate centre node, the root links straight to The Crossing.
    map.graph = buildMapGraph(42, { forced: [2, 2, 2, 2, 2] });
    if (version === "legacy") map.rolledNodes[TERMINAL_NODE_ID] = { kind: "narrative", house: 4 };
    else delete map.rolledNodes[TERMINAL_NODE_ID];
    const onEnterNode = vi.fn();
    act(() => root.render(<MapDiagram map={map} chart={chart} onEnterNode={onEnterNode} />));
    const node = '[role="button"][aria-label="The Crossing"]';
    expect(get(`[data-guide="node-${TERMINAL_NODE_ID}"]`).getAttribute("stroke")).toBe(NEUTRAL.gold);
    act(() => get(node).dispatchEvent(new FocusEvent("focusin", { bubbles: true })));
    expect(get(".map-node-card").textContent).toBe("The Crossing");
    expect(onEnterNode).not.toHaveBeenCalled();
    press(node, "Enter");
    expect(onEnterNode).toHaveBeenCalledWith(TERMINAL_NODE_ID);
  });

  it.each(["Enter", " "])("enters a node on the first %j activation and ignores key repeat", (key) => {
    const { prince, node, next } = setup();
    act(() => root.render(<GameTest path="/play" />));
    press(node, key, true);
    expect(cues()).toEqual([]);
    expect(loadPrince()).toEqual(prince);
    press(node, key);
    expect(cues()).toEqual(["commit"]);
    const run = loadPrince()!.runs[0]!;
    expect(run.map.currentNodeId).toBe(next);
    expect(run.encounter).not.toBeNull();
  });

  it("does not reopen the first map guide after a narrative-only encounter", () => {
    const prince = createStubPrince({ numRelationalEncounters: 0 });
    const run = beginRun(42);
    const nodeId = eligibleNext(run.map.graph, run.map.currentNodeId, run.map.visitedNodeIds)[0]!;
    run.map.currentNodeId = nodeId;
    run.map.visitedNodeIds.push(nodeId);
    run.map.rolledNodes[nodeId] = { kind: "narrative", house: 4 };
    run.map.outcomes[nodeId] = { nodeId, kind: "narrative", summary: "Left", lightDelta: 0, combusts: [] };
    prince.runs = [run];
    savePrince(prince);
    act(() => root.render(<GameTest path="/play" />));
    act(() => vi.advanceTimersByTime(TIMINGS.arrival.guide));
    expect(document.querySelector(".guide-overlay")).toBeNull();
    expect(container.querySelector('.screen-help-button')).not.toBeNull();
    expect(loadPrince()!.numRelationalEncounters).toBe(0);
  });

  it("previews a route and the node's card on hover or focus, preserving focus when the pointer leaves", () => {
    const { map, chart } = setup();
    map.graph = buildMapGraph(42, { forced: [2, 1, 1, 1, 1] });
    map.rolledNodes["2L"] = { kind: "narrative" };
    const node = '[data-guide="node-2L"]';
    const onEnterNode = vi.fn();
    act(() => root.render(<MapDiagram map={map} chart={chart} onEnterNode={onEnterNode} />));
    const control = get(node).closest('[role="button"]')!;
    const previewedRoute = () => container.querySelector('line[stroke-opacity="0.8"]');
    const ring = () => control.querySelector('.invite-ring')!;
    expect(previewedRoute()).toBeNull();
    act(() => control.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
    expect(previewedRoute()).not.toBeNull();
    expect(get(".map-node-card").textContent).toBe(MAP_COPY.kind.narrative);
    expect(ring().classList.contains("anim-invite-ring")).toBe(false);
    act(() => control.dispatchEvent(new MouseEvent("mouseout", { bubbles: true })));
    expect(previewedRoute()).toBeNull();
    act(() => control.dispatchEvent(new FocusEvent("focusin", { bubbles: true })));
    expect(previewedRoute()).not.toBeNull();
    act(() => control.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
    act(() => control.dispatchEvent(new MouseEvent("mouseout", { bubbles: true })));
    expect(previewedRoute()).not.toBeNull();
    expect(ring().classList.contains("anim-invite-ring")).toBe(false);
    const other = [...container.querySelectorAll('[role="button"]')].find((el) => el !== control)!;
    act(() => other.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
    expect(ring().classList.contains("anim-invite-ring")).toBe(false);
    act(() => other.dispatchEvent(new MouseEvent("mouseout", { bubbles: true })));
    act(() => control.dispatchEvent(new FocusEvent("focusout", { bubbles: true })));
    expect(previewedRoute()).toBeNull();
    expect(container.querySelector(".map-node-card")).toBeNull();
    expect(ring().classList.contains("anim-invite-ring")).toBe(true);
    expect(onEnterNode).not.toHaveBeenCalled();
  });

  it("leaves background clicks and passive thumbnails silent", () => {
    const { map, chart, node } = setup();
    const onEnterNode = vi.fn();
    act(() => root.render(<MapDiagram map={map} chart={chart} onEnterNode={onEnterNode} />));
    click(node);
    expect(onEnterNode).toHaveBeenCalledOnce();
    click('[data-guide="map"]');
    expect(cues()).toEqual([]);
    act(() => root.render(<MapDiagram map={map} chart={chart} />));
    click(node);
    expect(onEnterNode).toHaveBeenCalledOnce();
    expect(cues()).toEqual([]);
    expect(get(node).closest('[role="button"]')).toBeNull();
  });
});
