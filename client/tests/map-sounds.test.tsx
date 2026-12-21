import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MapDiagram } from "@/components/MapDiagram";
import { MAP_COPY } from "@/copy/map";
import { HOUSE_NAMES } from "@/copy/narrative";
import { HOUSES } from "@/data/houses";
import { nodeRuler } from "@/game/map-content";
import { GameTest } from "./game-layout";
import { loadPrince, savePrince } from "@/state/prince";
import { playUISound } from "@/audio/engine";
import { buildMapGraph, eligibleNext, TERMINAL_NODE_ID } from "@/game/map-gen";
import { beginRun } from "@/game/run";
import { unlockedPlanets } from "@/game/unlocks";
import { TIMINGS } from "@/svg/timings";
import { NEUTRAL } from "@/svg/palette";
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
  const prince = createStubPrince();
  const run = beginRun(42);
  prince.runs = [run];
  savePrince(prince);
  const next = eligibleNext(run.map.graph, run.map.currentNodeId, run.map.visitedNodeIds)[0]!;
  return { prince, map: run.map, unlocked: unlockedPlanets(prince.numRelationalEncounters), next, node: `[data-guide="node-${next}"]` };
}
const cues = () => vi.mocked(playUISound).mock.calls.map(([cue]) => cue);

describe("map feedback", () => {
  it.each(["new", "legacy"])("previews and enters The Crossing on a %s map", (version) => {
    const { map, unlocked } = setup();
    // With no intermediate centre node, the root links straight to The Crossing.
    map.graph = buildMapGraph(42, { forced: [2, 2, 2, 2, 2] });
    if (version === "legacy") map.rolledNodes[TERMINAL_NODE_ID] = { kind: "narrative", house: 4 };
    else delete map.rolledNodes[TERMINAL_NODE_ID];
    const onEnterNode = vi.fn();
    const render = (pinnedNodeId: string | null) => root.render(
      <MapDiagram map={map} unlockedPlanets={unlocked} pinnedNodeId={pinnedNodeId}
        onSelectNode={render} onEnterNode={onEnterNode} />
    );
    act(() => render(null));
    const node = '[role="button"][aria-label="The Crossing"]';
    expect(get(`[data-guide="node-${TERMINAL_NODE_ID}"]`).getAttribute("stroke")).toBe(NEUTRAL.gold);
    act(() => get(node).dispatchEvent(new FocusEvent("focusin", { bubbles: true })));
    expect(get(".map-node-card").textContent).toBe("The Crossing");
    press(node, "Enter");
    expect(get(node).getAttribute("aria-pressed")).toBe("true");
    expect(onEnterNode).not.toHaveBeenCalled();
    click(".map-node-card .ps-action");
    expect(onEnterNode).toHaveBeenCalledWith(TERMINAL_NODE_ID);
  });

  it.each(["Enter", " "])("pins a node's card on the first %j activation, ignoring key repeat, and travels from its button", (key) => {
    const { prince, map, unlocked, node, next } = setup();
    act(() => root.render(<GameTest path="/play" />));
    press(node, key, true);
    expect(cues()).toEqual([]);
    expect(container.querySelector(".map-node-card")).toBeNull();
    press(node, key);
    expect(cues()).toEqual(["select"]);
    expect(loadPrince()).toEqual(prince);
    expect(get(node).closest('[role="button"]')!.getAttribute("aria-pressed")).toBe("true");
    const content = map.rolledNodes[next]!;
    expect(get(".map-node-card").textContent).toBe(content.kind === "relational"
      ? `${MAP_COPY.kind.relational}${nodeRuler(content, unlocked).toUpperCase()}${MAP_COPY.enter}`
      : `${MAP_COPY.kind.narrative}${HOUSE_NAMES[content.house - 1]}${HOUSES[content.house - 1]!.gloss}${MAP_COPY.enter}`);
    click(".map-node-card .ps-action");
    expect(cues()).toEqual(["select", "commit"]);
    expect(loadPrince()!.runs[0]!.map.currentNodeId).toBe(next);
    expect(loadPrince()!.runs[0]!.encounter).not.toBeNull();
  });

  it("unpins a card from its node, the background and Escape, and moves the pin to another node", () => {
    const { prince, map } = setup();
    map.graph = buildMapGraph(42, { forced: [2, 1, 1, 1, 1] });
    map.rolledNodes["2L"] = map.rolledNodes["2R"] = { kind: "narrative", house: 4 };
    savePrince(prince);
    act(() => root.render(<GameTest path="/play" />));
    const left = '[data-guide="node-2L"]';
    const pressed = (node: string) => get(node).closest('[role="button"]')!.getAttribute("aria-pressed");
    click(left);
    expect(container.querySelector(".map-node-card .ps-action")).not.toBeNull();
    click(left);
    expect(container.querySelector(".map-node-card")).toBeNull();
    click(left);
    click('[data-guide="node-2R"]');
    expect([pressed(left), pressed('[data-guide="node-2R"]')]).toEqual(["false", "true"]);
    click(".map-content");
    expect(container.querySelector(".map-node-card")).toBeNull();
    click(left);
    expect(container.querySelector(".map-node-card")).not.toBeNull();
    act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(container.querySelector(".map-node-card")).toBeNull();
    expect(cues()).toEqual(["select", "dismiss", "select", "select", "dismiss", "select", "dismiss"]);
    expect(loadPrince()).toEqual(prince);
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
    const { map, unlocked } = setup();
    map.graph = buildMapGraph(42, { forced: [2, 1, 1, 1, 1] });
    map.rolledNodes["2L"] = { kind: "narrative", house: 4 };
    const node = '[data-guide="node-2L"]';
    const onSelectNode = vi.fn();
    act(() => root.render(<MapDiagram map={map} unlockedPlanets={unlocked} onSelectNode={onSelectNode} />));
    const control = get(node).closest('[role="button"]')!;
    const previewedRoute = () => container.querySelector('line[stroke-opacity="0.8"]');
    const ring = () => control.querySelector('.invite-ring')!;
    expect(previewedRoute()).toBeNull();
    act(() => control.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
    expect(previewedRoute()).not.toBeNull();
    // A card under the pointer names the encounter; only a pinned one can enter it.
    expect(get(".map-node-card").querySelector(".ps-action")).toBeNull();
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
    expect(onSelectNode).not.toHaveBeenCalled();
  });

  it("leaves background clicks and passive thumbnails silent", () => {
    const { map, unlocked, node } = setup();
    const onSelectNode = vi.fn();
    act(() => root.render(<MapDiagram map={map} unlockedPlanets={unlocked} onSelectNode={onSelectNode} />));
    click(node);
    expect(onSelectNode).toHaveBeenCalledOnce();
    click('[data-guide="map"]');
    expect(cues()).toEqual([]);
    act(() => root.render(<MapDiagram map={map} unlockedPlanets={unlocked} />));
    click(node);
    expect(onSelectNode).toHaveBeenCalledOnce();
    expect(cues()).toEqual([]);
    expect(get(node).closest('[role="button"]')).toBeNull();
  });
});
