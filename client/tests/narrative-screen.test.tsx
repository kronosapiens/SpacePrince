import { PlayerChartLayout } from "@/components/PlayerChartLayout";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EncounterNarrativeScreen } from "@/screens/EncounterNarrative";
import HousePreview from "@/screens/HousePreview";
import { beginRun, enterHouse } from "@/game/run";
import { PLANETS, SIGNS } from "@/game/data";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { HOUSE_03_SCENES } from "@/data/narrative/house-03";
import { houseVisit, type Choice } from "@/game/narrative";
import { EXCHANGE } from "@/copy/interface";
import { getScenario } from "@/data/narrative-scenarios";
import type { Prince, Run, SignName } from "@/game/types";
import { createStubPrince } from "./fixtures";
import { playStrike, playUISound, setTheme } from "@/audio/engine";
import { PLANET_PRIMARY } from "@/svg/palette";

vi.hoisted(() => {
  // Chart's optional numeric badges measure text through canvas.
  HTMLCanvasElement.prototype.getContext = () => null;
});
vi.mock("@/audio/engine", () => ({ setTheme: vi.fn(), playCombust: vi.fn(), playStrike: vi.fn(), playUISound: vi.fn() }));

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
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
  act(() => root.unmount());
  container.remove();
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** A Prince whose `house` holds `sign` and whose planets all sit outside it. */
function princeFor(house: number, sign: SignName = "Libra") {
  const prince = createStubPrince();
  prince.chart.ascendantSign = SIGNS[(SIGNS.indexOf(sign) - house + 13) % 12]!;
  for (const planet of PLANETS) prince.chart.planets[planet].sign = sign === "Aries" ? "Taurus" : "Aries";
  return prince;
}

/** Moon and Sun lightly damaged, Mars more, Venus at zero Health. */
function injure(run: Run, prince: Prince) {
  run.state.Moon.tension = 12;
  run.state.Sun.tension = 12;
  run.state.Mars.tension = 24;
  run.state.Venus.tension = getEffectiveStatsFromPlacement(prince.chart.planets.Venus).resolve;
}

function mount(house: number, prince: Prince = princeFor(house), state = injure, seed = 42) {
  const arrival = { ...beginRun(seed), light: 120 };
  state(arrival, prince);
  const run = enterHouse(arrival, prince.chart, house);
  const visit = houseVisit(run, prince)!;
  const row = (id: Choice) => `[data-guide="option-${visit.options.findIndex(o => o.id === id) + 1}"]`;
  const onCommit = vi.fn();
  const onClearEncounter = vi.fn();
  const render = (nextRun = run) => {
    if (nextRun.encounter?.kind !== "narrative") throw new Error("Expected narrative encounter");
    const nextEncounter = nextRun.encounter;
    act(() => root.render(<PlayerChartLayout className="narrative" chart={prince.chart} unlockedPlanets={[]}>
      <EncounterNarrativeScreen prince={prince} run={nextRun} encounter={nextEncounter}
        onCommit={onCommit} onClearEncounter={onClearEncounter} />
    </PlayerChartLayout>));
  };
  render();
  return { prince, run, row, resolve: visit.resolve, onCommit, onClearEncounter, render };
}
const element = (selector: string) => {
  const found = document.querySelector(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
};
const click = (selector: string) => act(() => {
  element(selector).dispatchEvent(new MouseEvent("click", { bubbles: true }));
});
const choose = (planet: string) => act(() => {
  element(`[data-guide="planet-self-${planet}"]`).dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true }));
});
const hoverPlanet = (planet: string) => act(() => {
  element(`[data-guide="planet-self-${planet}"]`).dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
});
const focus = (selector: string) => act(() => {
  element(selector).dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
});
const hoverOption = (index: number) => act(() => {
  element(`[data-guide="option-${index}"]`).dispatchEvent(new MouseEvent("pointerover", { bubbles: true }));
});
const leaveOption = (index: number) => act(() => {
  element(`[data-guide="option-${index}"]`).dispatchEvent(new MouseEvent("pointerout", { bubbles: true }));
});
const texts = (selector: string) => [...document.querySelectorAll(selector)].map((el) => el.textContent);

describe("house exchanges", () => {
  it("colors and scores the Sixth House in Cancer with the Moon even at zero Health", () => {
    mount(6, princeFor(6, "Cancer"), (run, prince) => {
      run.state.Moon.tension = getEffectiveStatsFromPlacement(prince.chart.planets.Moon).resolve;
    });
    expect(setTheme).toHaveBeenCalledWith("Moon", "narrative");
    expect(element(".narrative-coin stop").getAttribute("stop-color")).toBe(PLANET_PRIMARY.Moon);
    const cancer = [...document.querySelectorAll(".chart-svg text")].find((el) => el.textContent === "CAN");
    expect(cancer?.parentElement?.getAttribute("fill")).toBe(PLANET_PRIMARY.Moon);
    click('[data-guide="option-1"]');
    choose("sun");
    click(".narrative-continue");
    expect(playStrike).toHaveBeenCalledWith("Moon", "Sun");
  });

  it("previews Fortune from Joy without a house Fortune roll", () => {
    const { row, onCommit } = mount(5, createStubPrince({ seed: 760 }), () => {});
    expect(document.querySelector("g[aria-description]")).toBeNull();
    click(row("joy"));
    choose("mercury");
    expect(element(".narrative-continue").hasAttribute("disabled")).toBe(true);
    choose("moon");
    expect(element(".is-selected .option-aside").textContent).toBe("Venus’s Joy · +12 Fortune each to Mercury and Moon");
    hoverPlanet("mercury");
    expect(texts(".ps-value.is-changing")).toEqual(["Fortune 108 +12"]);
    click(".narrative-continue");
    expect(onCommit.mock.calls[0]![0].gains).toMatchObject({ Mercury: { luck: 12 }, Moon: { luck: 12 } });
  });

  it("keeps each planet’s gains beside its own cost when both pay the same amount", () => {
    const { row } = mount(7, createStubPrince({ seed: 760 }), injure, 3);
    click(row("D"));
    choose("mercury");
    choose("moon");
    expect(element(".is-selected .option-aside").textContent)
      .toBe("+12 Healing to Mercury for −12 Health · +12 Damage to Moon for −12 Health");
  });

  it("distinguishes new Stamina from Health and keeps the terms after commitment", () => {
    const { row, onCommit, render } = mount(4, createStubPrince({ seed: 760 }), () => {});
    choose("sun");
    expect(document.querySelector('g[aria-pressed="true"]')).toBeNull();
    click(row("B"));
    expect(element(".is-selected .option-aside").textContent).toBe("+24 Stamina to a planet for −24 Health");
    choose("sun");
    const terms = () => element(".is-selected .option-aside").textContent;
    expect(terms()).toBe("+24 Stamina to Sun for −24 Health");
    expect(texts(".ps-value.is-changing")).toEqual(["Health 48 −24", "Stamina 48 +24"]);
    click(".narrative-continue");
    render(onCommit.mock.calls[0]![0]);
    expect(terms()).toBe("+24 Stamina to Sun for −24 Health");
    expect(document.querySelector(".narrative-continue")).toBeNull();
  });

  it("shortens the track when spending earned Stamina limits the Health restored", () => {
    const { row, onCommit, render } = mount(2, createStubPrince({ seed: 760 }), (run) => {
      run.gains.Sun.resolve = 12;
      run.state.Sun.tension = 24;
    }, 1);
    const track = () => element('[data-guide="arc-self-sun"] > path').getAttribute("d");
    const before = track();
    click(row("C"));
    choose("sun");
    expect(texts(".ps-value.is-changing")).toEqual(["Health 36 +12", "Stamina 60 −12"]);
    expect(element(".is-selected .option-aside").textContent).toBe("+12 Health to Sun for −12 Stamina (earned)");
    const preview = track();
    expect(preview).not.toBe(before);
    click(".narrative-continue");
    render(onCommit.mock.calls[0]![0]);
    expect(track()).toBe(preview);
  });

  it("keeps No change as a drawn response without adding Leave", () => {
    const { row, run, onCommit } = mount(6, princeFor(6), injure, 1);
    expect(texts(".option-aside")).toEqual(["−12 Light", "No change"]);
    click(row("F"));
    click(".narrative-continue");
    expect(onCommit.mock.calls[0]![0]).toMatchObject({ state: run.state, gains: run.gains, light: run.light });
  });

  function visit(house: number, seed?: number) {
    const prince = createStubPrince({ seed: 760, numRelationalEncounters: 1 });
    return mount(house, prince, (run) => {
      run.light = 0;
      run.state.Mercury.tension = getEffectiveStatsFromPlacement(prince.chart.planets.Mercury).resolve;
      if (house !== 3) run.state.Moon.tension = getEffectiveStatsFromPlacement(prince.chart.planets.Moon).resolve - 12;
    }, seed);
  }

  it("shows the opening and drawn responses for the natal house sign", () => {
    const { run, row } = visit(3);
    if (run.encounter?.kind !== "narrative") throw new Error("Expected narrative encounter");
    const { text, lines } = getScenario(run.encounter.scenarioId);
    expect(element('[data-guide="narrative-text"]').textContent).toBe(text);
    expect(element(`${row("B")} .option-text`).firstChild?.textContent).toBe(lines.B);
    expect(element(`${row("B")} .option-aside`).textContent).toBe("Up to +12 Health to a planet · +12 Healing to another");
    expect(element(`${row("joy")} .option-text`).firstChild?.textContent).toBe(lines.joy);
  });

  it("starts the gallery at the requested sign and clears the choice when the sign changes", () => {
    act(() => root.render(
      <MemoryRouter initialEntries={["/gallery/houses?house=3&sign=Cancer"]}>
        <HousePreview />
      </MemoryRouter>,
    ));
    expect(HOUSE_03_SCENES.Cancer.map((scene) => scene.text)).toContain(element('[data-guide="narrative-text"]').textContent);
    click('[data-guide="option-1"]');
    expect(element(".option.is-selected")).toBeTruthy();
    const sign = element('[aria-label="House sign"]') as HTMLSelectElement;
    act(() => {
      sign.value = "Aries";
      sign.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(HOUSE_03_SCENES.Aries.map((scene) => scene.text)).toContain(element('[data-guide="narrative-text"]').textContent);
    expect(document.querySelector(".option.is-selected")).toBeNull();
  });

  it("asks for a student before the teacher and keeps the extra Joy lesson separate", () => {
    const { row, resolve, onCommit } = visit(3, 3);
    expect(element(row("joy")).textContent).toContain("Joy");
    click(row("D"));
    choose("moon");
    expect(element(".narrative-continue").hasAttribute("disabled")).toBe(true);
    choose("mercury");
    expect(element(".narrative-continue").hasAttribute("disabled")).toBe(false);
    click(row("joy"));
    choose("mercury");
    hoverPlanet("moon");
    expect(element(".ps-stats .is-changing").textContent).toContain("Healing");
    choose("moon");
    click(".narrative-continue");
    expect(onCommit).toHaveBeenCalledWith(resolve("joy", { chosen: "Mercury", partner: "Moon" }));
  });

  it("keeps an unaffordable Light price visible and allows payment without a target", () => {
    const { row, render, run, onCommit } = visit(6);
    expect(element(row("B")).hasAttribute("disabled")).toBe(true);
    expect(element(row("B")).textContent).toContain("−12 Light");
    render({ ...run, light: 12 });
    click(row("B"));
    click(".narrative-continue");
    expect(onCommit.mock.calls[0]![0]).toMatchObject({ light: 0, state: run.state });
  });

  it("previews the actual restoration on hover and pins it to the selected planet", () => {
    const prince = createStubPrince({ seed: 760, numRelationalEncounters: 1 });
    const { onCommit, render } = mount(4, prince, (run) => {
      run.state.Moon.tension = 12;
      run.state.Mercury.tension = 24;
    });
    click('[data-guide="option-1"]');
    const terms = () => element(".is-selected .option-aside").textContent;
    hoverPlanet("mercury");
    expect(terms()).toBe("+24 Health to Mercury");
    choose("moon");
    hoverPlanet("mercury");
    expect(terms()).toBe("+12 Health to Moon");
    expect(document.querySelector('[data-guide="arc-self-mercury"] .arc-diff')).toBeNull();
    expect(element('[data-guide="arc-self-moon"] .arc-diff')).toBeDefined();
    click(".narrative-continue");
    const next = onCommit.mock.calls[0]![0];
    expect(next.state).toMatchObject({ Moon: { tension: 0 }, Mercury: { tension: 24 } });
    render(next);
    expect(terms()).toBe("+12 Health to Moon");
  });

  it("warns when paying the last Health ends the run unless another planet recovers", () => {
    const { row, resolve, render, onCommit } = visit(12, 20);
    const lines = () => [...document.querySelectorAll(".option-text")].map(el => el.firstChild?.textContent);
    const before = lines();
    click(row("A"));
    expect(element(".is-selected .option-aside").textContent).toBe("−12 Health from a planet");
    choose("moon");
    expect(container.textContent).toContain(EXCHANGE.endsRun);
    click(row("C"));
    expect(element(".exchange-instruction").textContent).toBe("First choose a planet to pay.");
    expect(element(".is-selected .option-aside").textContent).toBe("Up to +24 Health to a planet for −all Health from another");
    choose("moon");
    choose("mercury");
    expect(container.textContent).not.toContain(EXCHANGE.endsRun);
    expect(element(".ps-health").textContent).toBe("Health 0 +24");
    expect(element(".is-selected .option-aside").textContent).toBe("+24 Health to Mercury for −12 Health from Moon");
    click(".narrative-continue");
    expect(onCommit).toHaveBeenCalledWith(resolve("C", { chosen: "Moon", partner: "Mercury" }));
    render(onCommit.mock.calls[0]![0]);
    expect(lines()).toEqual(before);
  });
});

describe("narrative chart interaction", () => {
  it("previews the same Light price for recovery from positive or zero Health on mobile", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    const { row, run, prince, onCommit } = mount(12, princeFor(12), injure, 1);
    const max = getEffectiveStatsFromPlacement(prince.chart.planets.Venus).resolve;
    click(row("F"));
    const terms = () => element(".is-selected .option-aside").textContent;
    expect(terms()).toBe("Up to +24 Health to a planet for −24 Light");
    expect(scroll).toHaveBeenCalledTimes(1);
    click('g[aria-label="Moon"] .planet-hit-area');
    expect(terms()).toBe("+12 Health to Moon for −24 Light");
    click('g[aria-label="Moon"] .planet-hit-area');
    click('g[aria-label="Venus"] .planet-hit-area');
    expect(element(".ps-health").textContent).toBe("Health 0 +24");
    expect(texts(".ps-stats .ps-value")).toContain(`Stamina ${max}`);
    expect(terms()).toBe("+24 Health to Venus for −24 Light");
    expect(onCommit).not.toHaveBeenCalled();
    click(".narrative-continue");
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit.mock.calls[0]![0].light).toBe(run.light - 24);
    delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
  });

  it("previews the planet giving up Damage and lets the player change either planet", () => {
    const { prince, onCommit } = mount(8, princeFor(8), (run, prince) => {
      run.state.Mars.tension = getEffectiveStatsFromPlacement(prince.chart.planets.Mars).resolve;
    });
    click('[data-guide="option-2"]');
    choose("sun");
    expect(element(".exchange-instruction").textContent).toBe("Sun selected. Now choose another planet.");
    focus('[data-guide="planet-self-mars"]');
    expect(element(".ps-stats .is-changing").textContent).toContain("Damage");
    expect(document.querySelector(".arc-diff")).toBeNull();
    choose("mars");
    hoverPlanet("sun");
    const max = getEffectiveStatsFromPlacement(prince.chart.planets.Sun).resolve;
    expect(element(".ps-health").textContent).toBe(`Health ${max}`);
    expect(texts(".ps-value.is-changing")).toEqual([`Stamina ${max} +24`]);
    expect(element(".is-selected .option-aside").textContent).toBe("+24 Stamina to Sun for −12 Damage from Mars");
    expect(texts(".is-selected .option-aside .stat-label")).toEqual(["Stamina", "Damage"]);
    choose("mars");
    expect(element(".narrative-continue").hasAttribute("disabled")).toBe(true);
    choose("mars");
    choose("sun");
    expect(document.querySelector('g[aria-pressed="true"]')).toBeNull();
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("keeps focus previews after pointer exit and restores the selected action over the chart", () => {
    const { onCommit } = mount(1, princeFor(1), () => {});
    click('[data-guide="option-1"]');
    focus('[data-guide="option-2"]');
    hoverOption(1);
    expect(element('.option.is-preview').getAttribute("data-guide")).toBe("option-1");
    leaveOption(1);
    expect(element('.option.is-preview').getAttribute("data-guide")).toBe("option-2");
    hoverPlanet("moon");
    expect(element('.option.is-preview').getAttribute("data-guide")).toBe("option-1");
    expect(element(".ps-stats .is-changing").textContent).toMatch(/^Stamina \d+ \+12$/);
    act(() => element('[data-guide="planet-self-moon"]').dispatchEvent(new MouseEvent("mouseout", {
      bubbles: true, relatedTarget: element('[data-guide="option-2"]'),
    })));
    expect(element('.option.is-preview').getAttribute("data-guide")).toBe("option-2");
    hoverOption(1);
    focus('[data-guide="option-2"]');
    expect(element('.option.is-preview').getAttribute("data-guide")).toBe("option-2");
    hoverOption(2);
    focus('[data-guide="planet-self-sun"]');
    expect(element('.option.is-preview').getAttribute("data-guide")).toBe("option-1");
    expect(element(".ps-stats .is-changing").textContent).toMatch(/^Stamina \d+ \+12$/);
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("clears target previews when changing options and cancels through Escape or background", () => {
    const { onCommit } = mount(4);
    click('[data-guide="option-2"]');
    hoverPlanet("moon");
    click('[data-guide="option-1"]');
    expect(document.querySelector(".ps-preview")).toBeNull();
    expect(document.querySelector(".arc-diff")).toBeNull();
    act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(document.querySelector(".option.is-selected")).toBeNull();
    choose("mars");
    expect(document.querySelector(".ps-name")).toBeNull();
    expect(onCommit).not.toHaveBeenCalled();
    click('[data-guide="option-2"]');
    click(".narrative");
    expect(document.querySelector(".option.is-selected")).toBeNull();
  });

  it("keeps targeting when Escape closes the guide, and commits a target through the open guide", () => {
    const { onCommit } = mount(4);
    click('[data-guide="option-1"]');
    click('[aria-label="Study this scene"]');
    act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(document.querySelector(".guide-overlay")).toBeNull();
    expect(element('[data-guide="option-1"]').getAttribute("aria-pressed")).toBe("true");
    click('[aria-label="Study this scene"]');
    choose("sun");
    click(".narrative-continue");
    click(".narrative-continue");
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(playUISound).toHaveBeenLastCalledWith("commit");
  });

  it("supplies Leave alone when neither the draw nor Joy has an eligible response", () => {
    const { onCommit } = mount(3, createStubPrince({ numRelationalEncounters: 0 }), () => {});
    expect(texts(".option-text")).toHaveLength(1);
    expect(element(".option-text").firstChild?.textContent).toBe("Leave");
    click('[data-guide="option-1"]');
    expect(onCommit).not.toHaveBeenCalled();
    click(".narrative-continue");
    expect(onCommit.mock.calls[0]![0].encounter.resolved).toBe(true);
  });
});
