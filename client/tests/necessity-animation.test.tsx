import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useNecessityAnimation } from "@/components/useNecessityAnimation";
import { TIMINGS } from "@/svg/timings";
import { blankSideState, chartRuler, seededChart } from "@/game/chart";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { PLANETS } from "@/game/data";

const audio = vi.hoisted(() => ({ play: vi.fn(), cancel: vi.fn(), combust: vi.fn() }));
vi.mock("@/audio/engine", () => ({ playNecessityNote: audio.play, playCombust: audio.combust }));

type Input = Parameters<typeof useNecessityAnimation>[0];
let result: ReturnType<typeof useNecessityAnimation>;
let root: Root;
let reducedMotion: boolean;
const chart = seededChart(7);
const timing = TIMINGS.necessity;
function Probe(props: Input) { result = useNecessityAnimation(props); return null; }
function render(input: Input) { act(() => root.render(<Probe {...input} />)); }
function advance(ms: number) { act(() => vi.advanceTimersByTime(ms)); }
function input(): Input {
  const state = blankSideState();
  state.Moon.tension = 30;
  return { id: "map-1", chart, state, necessity: [{ planet: "Moon", amount: 6 }], enabled: true };
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  audio.play.mockReturnValue(audio.cancel);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  reducedMotion = false;
  vi.stubGlobal("matchMedia", () => ({ matches: reducedMotion, addEventListener() {}, removeEventListener() {} }));
  root = createRoot(document.createElement("div"));
});
afterEach(() => {
  act(() => root.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
it("shows revival, then the tension appearing and settling, then committed state without mutation", () => {
  const props = input();
  props.uncombusts = [{ planet: "Moon", chance: 0.5, success: true }];
  render(props);
  expect(result.opening?.phase).toBe("revival");
  expect(result.opening?.revived).toEqual(["Moon"]);
  expect(result.state.Moon.tension).toBe(getEffectiveStatsFromPlacement(chart.planets.Moon).resolve);
  advance(timing.revival);
  expect(result.opening?.phase).toBe("reveal");
  expect(result.state.Moon.tension).toBe(24);
  expect(result.opening?.entries).toEqual(props.necessity);
  advance(timing.reveal);
  expect(result.opening?.phase).toBe("settle");
  expect(result.state).toEqual(props.state);
  advance(timing.settle);
  expect(result.active).toBe(false);
  expect(result.opening).toBeUndefined();
  expect(props.state.Moon.tension).toBe(30);
});
it("does not restart on ordinary rerenders", () => {
  const props = input();
  render(props);
  advance(timing.reveal);
  render({ ...props, necessity: props.necessity?.map((entry) => ({ ...entry })) });
  expect(result.opening?.phase).toBe("settle");
  advance(timing.settle);
  render({ ...props });
  expect(result.active).toBe(false);
  render({ ...props, id: "encounter-2" });
  expect(result.opening?.phase).toBe("reveal");
});
it("plays all seven planets in Macrobian order with progressive immutable state", () => {
  const props = input();
  props.necessity = [...PLANETS].reverse().map((planet) => ({ planet, amount: 12 }));
  for (const planet of PLANETS) props.state[planet].tension = 30;
  const original = structuredClone(props);
  render(props);
  const firstSnapshot = result.state;
  for (const [index, planet] of PLANETS.entries()) {
    expect(result.opening?.phase).toBe("reveal");
    expect(audio.play).toHaveBeenCalledTimes(index + 1);
    expect(audio.play).toHaveBeenLastCalledWith(chartRuler(chart), planet, (timing.reveal + timing.settle) / 1000);
    expect(result.opening?.entries).toEqual([props.necessity.find((entry) => entry.planet === planet)]);
    expect(result.opening?.revived).toBeUndefined();
    for (const [otherIndex, other] of PLANETS.entries()) {
      expect(result.state[other].tension).toBe(otherIndex < index ? 30 : 18);
    }
    advance(timing.reveal - 1);
    expect(result.opening?.phase).toBe("reveal");
    advance(1);
    expect(result.opening?.phase).toBe("settle");
    for (const [otherIndex, other] of PLANETS.entries()) {
      expect(result.state[other].tension).toBe(otherIndex <= index ? 30 : 18);
    }
    advance(timing.settle);
  }
  expect(result.active).toBe(false);
  expect(result.state).toEqual(props.state);
  expect(PLANETS.map((planet) => firstSnapshot[planet].tension)).toEqual(Array(7).fill(18));
  expect(props).toEqual(original);
  expect(audio.play.mock.calls.map((call) => call[1])).toEqual(PLANETS);
});
it("combusts a planet as its amount lands, holds the next planet, and ends once the rings clear", () => {
  const props = input();
  props.state.Moon.tension = getEffectiveStatsFromPlacement(chart.planets.Moon).resolve;
  props.state.Mercury.tension = 12;
  props.necessity = [{ planet: "Moon", amount: 6 }, { planet: "Mercury", amount: 12 }];
  const rings = TIMINGS.turn.combustRippleDuration;
  render(props);
  expect(result.combusting.size).toBe(0);
  advance(timing.reveal);
  expect([...result.combusting]).toEqual(["Moon"]);
  expect(audio.combust).toHaveBeenCalledExactlyOnceWith(chartRuler(chart), "Moon");
  advance(timing.settle + timing.combust - 1);
  expect(result.opening?.entries[0]?.planet).toBe("Moon");
  advance(1);
  expect(result.opening?.entries[0]?.planet).toBe("Mercury");
  advance(rings - timing.settle - timing.combust - 1);
  expect([...result.combusting]).toEqual(["Moon"]);
  advance(1);
  expect(result.combusting.size).toBe(0);

  render({ ...props, id: "map-2", necessity: [props.necessity[0]!] });
  advance(timing.reveal + rings - 1);
  expect(result.active).toBe(true);
  advance(1);
  expect(result.active).toBe(false);
});
it("plays only recorded planets for a noncontiguous roster", () => {
  const props = input();
  props.necessity = ["Saturn", "Venus", "Moon"].map((planet) => ({ planet: planet as "Saturn" | "Venus" | "Moon", amount: 12 }));
  for (const entry of props.necessity) props.state[entry.planet].tension = 24;
  props.state.Mars.tension = 9;
  render(props);
  for (const planet of ["Moon", "Venus", "Saturn"]) {
    expect(result.opening?.entries.map((entry) => entry.planet)).toEqual([planet]);
    expect(result.state.Mars.tension).toBe(9);
    advance(timing.reveal);
    expect(result.opening?.phase).toBe("settle");
    advance(timing.settle);
  }
  expect(result.active).toBe(false);
});
it("finishes successful revivals in order before necessity and retains each restoration", () => {
  const props = input();
  props.state.Saturn.tension = 20;
  props.uncombusts = [
    { planet: "Saturn", chance: 0.5, success: true },
    { planet: "Venus", chance: 0.5, success: false },
    { planet: "Moon", chance: 0.5, success: true },
  ];
  render(props);
  expect(result.opening).toMatchObject({ phase: "revival", entries: [], revived: ["Moon"] });
  expect(result.state.Saturn.tension).toBe(getEffectiveStatsFromPlacement(chart.planets.Saturn).resolve);
  advance(timing.revival);
  expect(result.opening).toMatchObject({ phase: "revival", entries: [], revived: ["Saturn"] });
  expect(result.state.Moon.tension).toBe(24);
  expect(result.state.Saturn.tension).toBe(getEffectiveStatsFromPlacement(chart.planets.Saturn).resolve);
  advance(timing.revival);
  expect(result.opening?.phase).toBe("reveal");
  expect(result.opening?.revived).toBeUndefined();
  expect(result.state.Saturn.tension).toBe(20);
  expect(result.state.Moon.tension).toBe(24);
});
it("finishes a revival-only map opening without a necessity sweep", () => {
  const props = input();
  props.necessity = [];
  props.state.Moon.tension = getEffectiveStatsFromPlacement(chart.planets.Moon).resolve / 2;
  props.uncombusts = [{ planet: "Moon", chance: 0.5, success: true }];
  render(props);
  expect(result.opening).toMatchObject({ phase: "revival", entries: [], revived: ["Moon"] });
  expect(result.state.Moon.tension).toBe(getEffectiveStatsFromPlacement(chart.planets.Moon).resolve);
  advance(timing.revival);
  expect(result.active).toBe(false);
  expect(result.state).toEqual(props.state);
  expect(audio.play).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});
it.each(["click", "Enter", "Escape"])("continues through %s and finishes without replaying on rerender", (gesture) => {
  const props = input();
  props.necessity!.push({ planet: "Saturn", amount: 12 });
  props.state.Saturn.tension = 24;
  const button = document.createElement("button");
  const action = vi.fn();
  const eventType = gesture === "click" ? "click" : "keydown";
  button.addEventListener(eventType, action);
  document.body.append(button);
  render(props);
  advance(timing.reveal + timing.settle);
  expect(result.state.Moon.tension).toBe(30);
  expect(result.state.Saturn.tension).toBe(12);
  const event = () => gesture === "click"
    ? new MouseEvent("click", { bubbles: true, cancelable: true })
    : new KeyboardEvent("keydown", { key: gesture, bubbles: true, cancelable: true });
  audio.cancel.mockClear();
  const gestureEvent = event();
  act(() => { button.dispatchEvent(gestureEvent); });
  expect(result.active).toBe(true);
  expect(result.state.Saturn.tension).toBe(12);
  expect(audio.cancel).not.toHaveBeenCalled();
  expect(gestureEvent.defaultPrevented).toBe(false);
  expect(action).toHaveBeenCalledOnce();
  const notesBeforeCompletion = audio.play.mock.calls.length;
  advance(10000);
  expect(audio.play).toHaveBeenCalledTimes(notesBeforeCompletion);
  expect(audio.cancel).toHaveBeenCalledOnce();
  expect(result.active).toBe(false);
  expect(result.state).toBe(props.state);
  expect(vi.getTimerCount()).toBe(0);
  render({ ...props, necessity: [...props.necessity!] });
  expect(result.active).toBe(false);
  act(() => { button.dispatchEvent(event()); });
  expect(action).toHaveBeenCalledTimes(2);
  button.remove();
});
it("clears scheduled work when disabled and on unmount", () => {
  const props = input();
  render(props);
  expect(vi.getTimerCount()).toBeGreaterThan(0);
  render({ ...props, enabled: false });
  expect(audio.cancel).toHaveBeenCalledOnce();
  expect(result.active).toBe(false);
  expect(result.state).toBe(props.state);
  expect(vi.getTimerCount()).toBe(0);
  render(props);
  audio.cancel.mockClear();
  act(() => root.render(null));
  expect(audio.cancel).toHaveBeenCalledOnce();
  const notesAtUnmount = audio.play.mock.calls.length;
  advance(10000);
  expect(audio.play).toHaveBeenCalledTimes(notesAtUnmount);
  expect(vi.getTimerCount()).toBe(0);
});
it.each(["disabled", "reduced motion", "no record"])("shows settled state immediately for %s", (mode) => {
  const props = input();
  if (mode === "disabled") props.enabled = false;
  if (mode === "reduced motion") reducedMotion = true;
  if (mode === "no record") props.necessity = undefined;
  render(props);
  expect(result.active).toBe(false);
  expect(result.state).toBe(props.state);
  expect(result.opening).toBeUndefined();
  expect(audio.play).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
});
