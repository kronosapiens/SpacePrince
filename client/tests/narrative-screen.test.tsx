import { PlayerChartLayout } from "@/components/PlayerChartLayout";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EncounterNarrativeScreen } from "@/screens/EncounterNarrative";
import HousePreview from "@/screens/HousePreview";
import { beginNarrativeEncounter } from "@/game/encounter";
import { beginRun } from "@/game/run";
import { PLANETS, SIGNS } from "@/game/data";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { NARRATIVE_SCENARIOS } from "@/data/narrative-scenarios";
import { HOUSE_03_SCENES } from "@/data/house-drafts/house-03";
import { draftVisit } from "@/data/house-drafts/resolve";
import { DRAFT_ENDS_RUN } from "@/copy/draft-exchange";
import { houseSign } from "@/game/chart";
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

function mount(house: number, prince: Prince = princeFor(house), state = injure, rules: "live" | "draft" = "live") {
  const sign = houseSign(prince.chart, house);
  const scenario = NARRATIVE_SCENARIOS.find((s) => s.house === house && s.sign === sign)!;
  const run = { ...beginRun(42), light: 120 };
  for (const planet of PLANETS) run.state[planet].tension = 0;
  state(run, prince);
  const encounter = beginNarrativeEncounter({ run, house, scenarioId: scenario.scenarioId });
  run.encounter = encounter;
  const onCommit = vi.fn();
  const onClearEncounter = vi.fn();
  const render = (nextRun = run) => {
    if (nextRun.encounter?.kind !== "narrative") throw new Error("Expected narrative encounter");
    const nextEncounter = nextRun.encounter;
    act(() => root.render(<PlayerChartLayout className="narrative" chart={prince.chart} unlockedPlanets={[]}>
      <EncounterNarrativeScreen prince={prince} run={nextRun} encounter={nextEncounter}
        draft={rules === "draft"} hideGuide={rules === "draft"}
        onCommit={onCommit} onClearEncounter={onClearEncounter} />
    </PlayerChartLayout>));
  };
  render();
  return { prince, run, scenario, onCommit, onClearEncounter, render };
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
  const canContinue = () => !element(".narrative-continue").hasAttribute("disabled");
  it("colors and scores the Sixth House in Cancer with the Moon even when dark", () => {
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

  it("shows Mars's fall before selection and the adjusted price once Fortune makes it affordable", () => {
    const { run, render, onCommit } = mount(2, createStubPrince({ seed: 41889 }), () => {});
    expect(element(".exchange-terms").textContent).toBe("Mars in fall · Health cost +24");
    click('[data-guide="option-1"]');
    choose("mars");
    expect(canContinue()).toBe(false);
    render({ ...run, encounter: { ...run.encounter!, fortunate: ["Mars"] } });
    choose("mars");
    expect(element(".is-selected .option-aside").textContent).toBe("Mars pays 24 Health for +12 max Health.");
    expect(element(".ps-ratio").textContent).toBe("Health36/36→ 12/48");
    click(".narrative-continue");
    expect(onCommit.mock.calls[0]![0].state.Mars.tension).toBe(36);
  });

  it("asks for a teacher first, then offers only weaker students", () => {
    mount(3, createStubPrince({ seed: 760 }), () => {});
    click('[data-guide="option-1"]');
    expect(element(".exchange-instruction").textContent).toBe("Select a planet to teach Healing.");
    choose("mercury");
    expect(element(".exchange-instruction").textContent).toContain("less Healing than Mercury");
    expect(element(".exchange-joy").textContent).toBe("Moon's Joy · +12 Fortune for the student");
    choose("venus");
    expect(canContinue()).toBe(false);
    choose("mars");
    expect(canContinue()).toBe(true);
    expect(element(".exchange-instruction").textContent).toBe("Mars learns from Mercury · +12 Healing");
    expect(element(".exchange-joy").textContent).toBe("Moon's Joy · +12 Fortune for Mars");
    expect(element(".is-selected .option-aside").textContent).toBe("Mercury pays 12 Health to give +12 Healing.");
  });

  it("previews the two action gains and one Fortune gain at Creativity", () => {
    mount(5, createStubPrince({ seed: 760 }), () => {});
    click('[data-guide="option-3"]');
    choose("mercury");
    expect(texts(".ps-effect > div")).toEqual(["Healing 36 → 48", "Damage 36 → 48", "Fortune 108 → 120"]);
    expect(element(".ps-ratio").textContent).toBe("Health48/48→ 24/48");
  });

  it("keeps the chosen gain visible after it stops being the lowest stat at Pilgrimage", () => {
    const { onCommit, render } = mount(9, createStubPrince({ seed: 760 }), () => {});
    click('[data-guide="option-2"]');
    choose("mercury");
    const gain = element(".exchange-instruction").textContent;
    expect(gain).toBe("Mercury +24 Healing");
    click(".narrative-continue");
    render(onCommit.mock.calls[0]![0]);
    expect(element(".exchange-instruction").textContent).toBe(gain);
  });

  it("requires an option before targeting and advances on a single Continue", () => {
    const { onCommit, onClearEncounter, render } = mount(4, createStubPrince({ seed: 760 }), () => {});
    expect(texts(".light-stack-row button")).toEqual(["Continue"]);
    choose("sun");
    expect(document.querySelector('g[aria-pressed="true"]')).toBeNull();
    click('[data-guide="option-2"]');
    choose("sun");
    expect(canContinue()).toBe(false);
    expect(element(".exchange-instruction").textContent).toContain("+12 max Health each");
    choose("moon");
    expect(document.querySelectorAll('g[aria-pressed="true"]')).toHaveLength(2);
    expect(document.querySelectorAll(".arc-diff")).toHaveLength(2);
    expect(canContinue()).toBe(true);
    click('[data-guide="option-1"]');
    expect(document.querySelector('g[aria-pressed="true"]')).toBeNull();
    expect(canContinue()).toBe(false);
    choose("sun");
    expect(element(".ps-ratio").textContent).toBe("Health48/48→ 24/72");
    expect(document.querySelectorAll(".arc-diff")).toHaveLength(1);
    expect(onCommit).not.toHaveBeenCalled();
    click(".narrative-continue");
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit.mock.calls[0]![0].gains).toMatchObject({ Sun: { resolve: 24 }, Moon: { resolve: 0 } });
    render(onCommit.mock.calls[0]![0]);
    act(() => { vi.advanceTimersByTime(1500); });
    expect(onClearEncounter).toHaveBeenCalledTimes(1);
  });

  it("names the first planet as payer and lets the player switch to Leave", () => {
    const { run, onCommit } = mount(7, createStubPrince({ seed: 760 }));
    expect(element('[data-guide="option-3"] .option-text').firstChild?.textContent).toBe("Leave");
    expect(texts(".option-aside")).toEqual([
      "The first planet pays 24 Health.", "Both planets pay 12 Health.", "Everything stays as-is",
    ]);
    click('[data-guide="option-1"]');
    choose("sun");
    expect(canContinue()).toBe(false);
    choose("venus");
    expect(canContinue()).toBe(true);
    expect(element(".exchange-instruction").textContent).toContain("Sun +12 Healing · Venus +12 Damage");
    expect(element(".is-selected .option-aside").textContent).toBe("Sun pays 24 Health.");
    click('[data-guide="option-3"]');
    expect(document.querySelector('g[aria-pressed="true"]')).toBeNull();
    expect(canContinue()).toBe(true);
    expect(onCommit).not.toHaveBeenCalled();
    click(".narrative-continue");
    expect(onCommit.mock.calls[0]![0]).toMatchObject({ state: run.state, gains: run.gains, light: run.light });
  });

  it("shows the discounted prices of both planets as the pair is chosen", () => {
    const { run, render, onCommit } = mount(7, createStubPrince({ seed: 760 }), () => {});
    render({ ...run, encounter: { ...run.encounter!, fortunate: ["Mercury", "Moon"] } });
    const terms = () => element(".is-selected .option-aside").textContent;
    click('[data-guide="option-1"]');
    hoverPlanet("mercury");
    expect(terms()).toBe("Mercury pays 12 Health.");
    click('[data-guide="option-2"]');
    choose("mercury");
    hoverPlanet("moon");
    expect(terms()).toBe("Mercury and Moon both pay 0 Health.");
    choose("sun");
    expect(terms()).toBe("Mercury pays 0 Health · Sun pays 12 Health.");
    click(".narrative-continue");
    expect(onCommit.mock.calls[0]![0].state).toMatchObject({ Mercury: { tension: 0 }, Sun: { tension: 12 } });
  });
});

describe("draft house previews", () => {
  function visit(house: number) {
    const prince = createStubPrince({ seed: 760, numRelationalEncounters: 1 });
    const screen = mount(house, prince, (run) => {
      run.light = 0;
      run.state.Mercury.tension = getEffectiveStatsFromPlacement(prince.chart.planets.Mercury).resolve;
      if (house !== 3) run.state.Moon.tension = getEffectiveStatsFromPlacement(prince.chart.planets.Moon).resolve - 12;
    }, "draft");
    const draft = draftVisit(screen.run, prince)!;
    const row = (id: string) => `[data-guide="option-${draft.options.findIndex(o => o.id === id) + 1}"]`;
    return { ...screen, row, resolve: draft.resolve };
  }

  it("shows the opening and drawn responses for the natal house sign", () => {
    const { prince, row } = visit(3);
    const { text, lines } = HOUSE_03_SCENES[houseSign(prince.chart, 3)];
    expect(element('[data-guide="narrative-text"]').textContent).toBe(text);
    expect(element(`${row("D")} .option-text`).firstChild?.textContent).toBe(lines.D);
    expect(element(`${row("joy")} .option-text`).firstChild?.textContent).toBe(lines.joy);
  });

  it("starts the gallery at the requested sign and clears the choice when the sign changes", () => {
    act(() => root.render(
      <MemoryRouter initialEntries={["/gallery/houses?draft&house=3&sign=Cancer"]}>
        <HousePreview />
      </MemoryRouter>,
    ));
    expect(element('[data-guide="narrative-text"]').textContent).toBe(HOUSE_03_SCENES.Cancer.text);
    click('[data-guide="option-1"]');
    expect(element(".option.is-selected")).toBeTruthy();
    const sign = element('[aria-label="House sign"]') as HTMLSelectElement;
    act(() => {
      sign.value = "Aries";
      sign.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(element('[data-guide="narrative-text"]').textContent).toBe(HOUSE_03_SCENES.Aries.text);
    expect(document.querySelector(".option.is-selected")).toBeNull();
  });

  it("asks for a student before the teacher and keeps the extra Joy lesson separate", () => {
    const { row, resolve, onCommit } = visit(3);
    expect(element(row("joy")).textContent).toContain("Joy");
    click(row("D"));
    choose("moon");
    expect(element(".narrative-continue").hasAttribute("disabled")).toBe(true);
    choose("mercury");
    expect(element(".narrative-continue").hasAttribute("disabled")).toBe(false);
    click(row("joy"));
    choose("mercury");
    hoverPlanet("moon");
    expect(element(".ps-effect").textContent).toContain("Healing");
    choose("moon");
    click(".narrative-continue");
    expect(onCommit).toHaveBeenCalledWith(resolve("joy", { chosen: "Mercury", partner: "Moon" }));
  });

  it("keeps an unaffordable Light price visible and allows payment without a target", () => {
    const { row, render, run, onCommit } = visit(6);
    expect(element(row("B")).hasAttribute("disabled")).toBe(true);
    expect(element(row("B")).textContent).toContain("12 Light");
    render({ ...run, light: 12 });
    click(row("B"));
    click(".narrative-continue");
    expect(onCommit.mock.calls[0]![0]).toMatchObject({ light: 0, state: run.state });
  });

  it("previews the hovered planet’s actual restoration and commits only the selected planet", () => {
    const prince = createStubPrince({ seed: 760, numRelationalEncounters: 1 });
    const { onCommit, render } = mount(4, prince, (run) => {
      run.state.Moon.tension = 12;
      run.state.Mercury.tension = 24;
    }, "draft");
    click('[data-guide="option-1"]');
    const terms = () => element(".is-selected .option-aside").textContent;
    choose("moon");
    expect(terms()).toBe("Moon regains 12 Health");
    hoverPlanet("mercury");
    expect(terms()).toBe("Mercury regains 24 Health");
    click(".narrative-continue");
    const next = onCommit.mock.calls[0]![0];
    expect(next.state).toMatchObject({ Moon: { tension: 0 }, Mercury: { tension: 24 } });
    render(next);
    expect(terms()).toBe("Moon regains 12 Health");
  });

  it("distinguishes losing the last planet from exchanging it for a dark one", () => {
    const { row, resolve, render, onCommit } = visit(12);
    const lines = () => [...document.querySelectorAll(".option-text")].map(el => el.firstChild?.textContent);
    const before = lines();
    click(row("A"));
    choose("moon");
    expect(container.textContent).toContain(DRAFT_ENDS_RUN);
    click(row("C"));
    choose("moon");
    choose("mercury");
    expect(container.textContent).not.toContain(DRAFT_ENDS_RUN);
    expect(element(".ps-ratio-preview").textContent).toContain("→ 24/");
    expect(element(".is-selected .option-aside").textContent).toContain("Mercury regains 24 Health");
    click(".narrative-continue");
    expect(onCommit).toHaveBeenCalledWith(resolve("C", { chosen: "Moon", partner: "Mercury" }));
    render(onCommit.mock.calls[0]![0]);
    expect(lines()).toEqual(before);
  });
});

describe("narrative chart interaction", () => {
  it("offers dark planets on mobile and confirms Light spent without restoring Health", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    const { run, prince, onCommit } = mount(12);
    const max = getEffectiveStatsFromPlacement(prince.chart.planets.Venus).resolve;
    click('[data-guide="option-2"]');
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(element('[data-guide="planet-self-moon"]').closest('[role="button"]')).toBeNull();
    click('g[aria-label="Venus"] .planet-hit-area');
    expect(element(".ps-ratio").textContent).toBe(`Health0/${max}→ 0/${max + 24}`);
    expect(element(".exchange-instruction").textContent).toBe("Venus stays dark · +24 max Health");
    expect(onCommit).not.toHaveBeenCalled();
    click(".narrative-continue");
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit.mock.calls[0]![0].light).toBe(run.light - 36);
    delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
  });

  it("previews the dark planet giving up Damage, and lets the player change either planet", () => {
    const { onCommit } = mount(8, princeFor(8), (run, prince) => {
      run.state.Mars.tension = getEffectiveStatsFromPlacement(prince.chart.planets.Mars).resolve;
    });
    click('[data-guide="option-2"]');
    choose("sun");
    expect(element(".exchange-instruction").textContent).toBe("Sun +24 max Health · Select a dark planet.");
    focus('[data-guide="planet-self-mars"]');
    expect(element(".ps-effect").textContent).toContain("Damage");
    expect(document.querySelectorAll(".arc-diff")).toHaveLength(1);
    choose("mars");
    expect(element(".exchange-instruction").textContent).toBe("Sun +24 max Health · Mars −12 Damage");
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
    expect(element(".ps-ratio").textContent).toContain("→");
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
    expect(element(".ps-ratio").textContent).toContain("→");
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("clears target previews when changing options and cancels through Escape or background", () => {
    const { onCommit } = mount(4);
    click('[data-guide="option-2"]');
    hoverPlanet("moon");
    click('[data-guide="option-1"]');
    expect(document.querySelector(".ps-effect")).toBeNull();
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

  it("keeps Leave available when no planets can train", () => {
    const { onCommit } = mount(3, createStubPrince({ numRelationalEncounters: 0 }));
    expect(texts(".option:disabled")).toHaveLength(2);
    click('[data-guide="option-3"]');
    expect(onCommit).not.toHaveBeenCalled();
    click(".narrative-continue");
    expect(onCommit.mock.calls[0]![0].encounter.resolved).toBe(true);
  });
});
