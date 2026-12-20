import { PlayerChartLayout } from "@/components/PlayerChartLayout";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EncounterNarrativeScreen } from "@/screens/EncounterNarrative";
import { beginNarrativeEncounter } from "@/game/encounter";
import { beginRun } from "@/game/run";
import { PLANETS, SIGNS } from "@/game/data";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import { NARRATIVE_SCENARIOS } from "@/data/narrative-scenarios";
import { HOUSE_PREVIEW_SCENES } from "@/data/narrative/house-preview";
import type { NarrativeScenario } from "@/game/narrative";
import type { Prince, Run, SignName } from "@/game/types";
import { createStubPrince } from "./fixtures";
import { playUISound } from "@/audio/engine";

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
  run.state.Moon.tension = 10;
  run.state.Sun.tension = 10;
  run.state.Mars.tension = 24;
  run.state.Venus.tension = getEffectiveStatsFromPlacement(prince.chart.planets.Venus).resolve;
}

function mount(house: number, prince: Prince = princeFor(house), state = injure, previewScenario?: NarrativeScenario) {
  const sign = SIGNS[(SIGNS.indexOf(prince.chart.ascendantSign) + house - 1) % 12]!;
  const scenario = previewScenario ?? NARRATIVE_SCENARIOS.find((s) => s.house === house && s.sign === sign)!;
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
        previewScenario={previewScenario} onCommit={onCommit} onClearEncounter={onClearEncounter} />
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

describe("gallery exchanges", () => {
  const canContinue = () => !element(".narrative-continue").hasAttribute("disabled");
  it("shows Mars's fall before selection and the adjusted price once Fortune makes it affordable", () => {
    const { run, render, onCommit } = mount(2, createStubPrince({ seed: 41889 }), () => {}, HOUSE_PREVIEW_SCENES[1]);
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
    mount(3, createStubPrince({ seed: 760 }), () => {}, HOUSE_PREVIEW_SCENES[2]);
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
    mount(5, createStubPrince({ seed: 760 }), () => {}, HOUSE_PREVIEW_SCENES[4]);
    click('[data-guide="option-3"]');
    choose("mercury");
    expect(texts(".ps-effect > div")).toEqual(["Healing 36 → 48", "Damage 36 → 48", "Fortune 108 → 120"]);
    expect(element(".ps-ratio").textContent).toBe("Health48/48→ 24/48");
  });

  it("keeps the chosen gain visible after it stops being the lowest stat at Pilgrimage", () => {
    const { onCommit, render } = mount(9, createStubPrince({ seed: 760 }), () => {}, HOUSE_PREVIEW_SCENES[8]);
    click('[data-guide="option-2"]');
    choose("mercury");
    const gain = element(".exchange-instruction").textContent;
    expect(gain).toBe("Mercury +24 Healing");
    click(".narrative-continue");
    render(onCommit.mock.calls[0]![0]);
    expect(element(".exchange-instruction").textContent).toBe(gain);
  });

  it("requires an option before targeting and advances on a single Continue", () => {
    const { onCommit, onClearEncounter, render } = mount(4, createStubPrince({ seed: 760 }), () => {}, HOUSE_PREVIEW_SCENES[3]);
    expect(texts(".light-stack-row button")).toEqual(["Continue"]);
    choose("sun");
    expect(document.querySelector('g[aria-pressed="true"]')).toBeNull();
    click('[data-guide="option-2"]');
    choose("sun");
    expect(canContinue()).toBe(false);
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
    const { run, onCommit } = mount(7, createStubPrince({ seed: 760 }), injure, HOUSE_PREVIEW_SCENES[6]);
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
    const { run, render, onCommit } = mount(7, createStubPrince({ seed: 760 }), () => {}, HOUSE_PREVIEW_SCENES[6]);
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

// House IV brings a planet back for Healing, House XI restores for Light,
// and House VI grows Damage for tension.
describe("narrative chart interaction", () => {
  it("offers eligible mobile targets and commits revival through the shared handler", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const scroll = vi.fn();
    HTMLElement.prototype.scrollIntoView = scroll;
    const { onCommit } = mount(4);
    click('[data-guide="option-1"]');
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(element('[data-guide="planet-self-moon"]').closest('[role="button"]')).toBeNull();
    expect(element('[data-guide="planet-self-venus"]').closest('[role="button"]')).not.toBeNull();
    click('g[aria-label="Venus"] .planet-hit-area');
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCommit.mock.calls[0]![0].gains.Venus.testimony).toBe(-12);
    delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
  });

  it("previews revival by focus and commits once on target activation", () => {
    const { run, onCommit, render } = mount(4);
    const options = texts(".option-aside");
    hoverOption(1);
    expect(document.querySelector(".option.is-selected")).toBeNull();
    expect(element('[data-guide="planet-self-moon"]').closest('[role="button"]')).not.toBeNull();
    click('[data-guide="option-1"]');
    expect(document.querySelector("select")).toBeNull();
    expect(document.querySelector('[data-guide="incoming"]')).not.toBeNull();
    expect(element('[data-guide="planet-self-moon"]').closest('[role="button"]')).toBeNull();
    click('[data-guide="option-1"]');
    expect(onCommit).not.toHaveBeenCalled();
    focus('[data-guide="planet-self-venus"]');
    expect(document.querySelector('[data-guide="arc-self-venus"] .arc-diff')).not.toBeNull();
    expect(element(".ps-effect").textContent).toBe(`Heal ${run.state.Venus.tension / 2}`);
    expect(document.querySelector(".ps-action")).toBeNull();
    expect(onCommit).not.toHaveBeenCalled();
    act(() => {
      const target = element('[data-guide="planet-self-venus"]');
      target.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
      target.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(vi.mocked(playUISound).mock.calls.filter(([cue]) => cue === "commit")).toHaveLength(1);
    const next = onCommit.mock.calls[0]![0];
    expect(next.light).toBe(run.light);
    expect(next.state.Venus.tension).toBe(run.state.Venus.tension / 2);
    render(next);
    expect(texts(".option-aside")).toEqual(options);
    expect(element(".option.is-selected").getAttribute("data-guide")).toBe("option-1");
  });

  it("previews multiple targets and applies the activated planet without a preceding hover", () => {
    const { run, onCommit } = mount(11);
    const aside = element('[data-guide="option-aside-1"]').textContent;
    expect(aside).toBe("Expend 48 Light · Heal 24 on a chosen planet");
    click('[data-guide="option-1"]');
    hoverPlanet("moon");
    expect(element('[data-guide="option-aside-1"]').textContent).toBe(aside);
    expect(element(".ps-effect").textContent).toBe("Heal 10");
    hoverPlanet("mars");
    expect(element(".ps-name").textContent).toContain("MARS");
    expect(element(".ps-effect").textContent).toBe("Heal 24");
    expect(element('[data-guide="option-aside-1"]').textContent).toBe(aside);
    expect(onCommit).not.toHaveBeenCalled();
    click('[data-guide="planet-self-venus"]');
    const next = onCommit.mock.calls[0]![0];
    expect(next.state.Mars.tension).toBe(24);
    expect(next.state.Moon.tension).toBe(10);
    expect(next.state.Venus.tension).toBe(run.state.Venus.tension - 24);
    expect(next.light).toBe(72);
  });

  it("keeps the joy's restoring at its own amount while previewing and applying it per planet", () => {
    const { run, onCommit } = mount(11);
    const aside = "Jupiter's Joy · Expend 96 Light · Heal 24 on each planet";
    expect(element('[data-guide="option-aside-2"]').textContent).toBe(aside);
    choose("sun");
    hoverOption(2);
    expect(element(".ps-name").textContent).toContain("SUN");
    expect(element(".ps-effect").textContent).toBe("Heal 10");
    expect(document.querySelector('[data-guide="arc-self-sun"] .arc-diff')).not.toBeNull();
    expect(document.querySelector('[data-guide="arc-self-venus"] .arc-diff')).not.toBeNull();
    expect(element('[data-guide="option-aside-2"]').textContent).toBe(aside);
    expect(onCommit).not.toHaveBeenCalled();
    click('[data-guide="option-2"]');
    const next = onCommit.mock.calls[0]![0];
    expect(next.state.Sun.tension).toBe(0);
    expect(next.state.Moon.tension).toBe(0);
    expect(next.state.Mars.tension).toBe(0);
    expect(next.state.Venus.tension).toBe(run.state.Venus.tension - 24);
    expect(next.light).toBe(24);
  });

  it("keeps the selected target action separate from option previews", () => {
    const { onCommit } = mount(6);
    click('[data-guide="option-1"]');
    hoverPlanet("sun");
    expect(element(".ps-effect").textContent).toBe("Damage 24");
    hoverOption(3);
    expect(element('.option.is-selected').getAttribute("data-guide")).toBe("option-1");
    expect(document.querySelector(".ps-effect")).toBeNull();
    leaveOption(3);
    hoverPlanet("moon");
    expect(element(".ps-effect").textContent).toBe("Damage 14");
    hoverOption(3);
    choose("mars");
    const next = onCommit.mock.calls[0]![0];
    expect(next.state.Mars.tension).toBe(48);
    expect(next.gains.Mars.affliction).toBe(12);
    expect(next.light).toBe(120);
  });

  it("previews the fortunate target's actual Damage in the house terms and chart", () => {
    const { run, render, onCommit } = mount(6);
    render({ ...run, encounter: { ...run.encounter!, fortunate: ["Sun"] } });
    expect(texts(".option-aside")[1]).toContain("Damage 24 each (12 with Fortune)");
    click('[data-guide="option-1"]');
    hoverPlanet("sun");
    expect(texts(".option-aside")[0]).toBe("Damage 12 on Sun · +12 Damage");
    expect(element(".ps-effect").textContent).toBe("Damage 12");
    expect(document.querySelectorAll('[data-guide="incoming"] .invite-ring circle')).toHaveLength(1);
    choose("sun");
    expect(onCommit.mock.calls[0]![0].state.Sun.tension).toBe(run.state.Sun.tension + 12);
  });

  it("keeps focus previews after pointer exit and restores the selected action over the chart", () => {
    const { onCommit } = mount(11);
    click('[data-guide="option-1"]');
    focus('[data-guide="option-2"]');
    hoverOption(1);
    expect(element('.option.is-preview').getAttribute("data-guide")).toBe("option-1");
    leaveOption(1);
    expect(element('.option.is-preview').getAttribute("data-guide")).toBe("option-2");
    hoverPlanet("moon");
    expect(element('.option.is-preview').getAttribute("data-guide")).toBe("option-1");
    expect(element(".ps-effect").textContent).toBe("Heal 10");
    act(() => element('[data-guide="planet-self-moon"]').dispatchEvent(new MouseEvent("mouseout", {
      bubbles: true, relatedTarget: element('[data-guide="option-2"]'),
    })));
    expect(element('.option.is-preview').getAttribute("data-guide")).toBe("option-2");
    hoverOption(1);
    focus('[data-guide="option-2"]');
    expect(element('.option.is-preview').getAttribute("data-guide")).toBe("option-2");
    hoverOption(2);
    focus('[data-guide="planet-self-mars"]');
    expect(element('.option.is-preview').getAttribute("data-guide")).toBe("option-1");
    expect(element(".ps-effect").textContent).toBe("Heal 24");
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("clears target previews when changing options and cancels through Escape or background", () => {
    const { onCommit } = mount(4);
    click('[data-guide="option-2"]');
    hoverPlanet("moon");
    click('[data-guide="option-1"]');
    expect(document.querySelector(".ps-effect")).toBeNull();
    expect(document.querySelector('[data-guide="incoming"]')).not.toBeNull();
    act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(document.querySelector(".option.is-selected")).toBeNull();
    expect(document.querySelector('[data-guide="incoming"]')).toBeNull();
    choose("mars");
    expect(element(".ps-name").textContent).toContain("MARS");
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
    choose("venus");
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(playUISound).toHaveBeenLastCalledWith("commit");
  });

  it("names the planets in the house and their terms, except at an angle", () => {
    const withSaturn = (house: number) => {
      const prince = princeFor(house, "Capricorn");
      Object.assign(prince.chart.planets.Saturn, { sign: "Capricorn", dignity: "Domicile" });
      return prince;
    };
    mount(2, withSaturn(2));
    expect(element(".narrative-occupants").textContent).toBe("Saturn is in domicile: the terms are better.");
    expect(texts(".option-aside")).toEqual(["Damage 12 on a chosen planet · +12 Healing", "Expend 24 Light"]);
    mount(4, withSaturn(4));
    expect(document.querySelector(".narrative-occupants")).toBeNull();
  });

  it("commits an untargeted option on first activation and keeps its result highlighted", () => {
    const { onCommit, render } = mount(2);
    const aside = element('[data-guide="option-aside-2"]').textContent;
    click('[data-guide="option-2"]');
    expect(vi.mocked(playUISound).mock.calls).toEqual([["commit"]]);
    expect(document.querySelector(".ps-action")).toBeNull();
    expect(onCommit).toHaveBeenCalledTimes(1);
    const next = onCommit.mock.calls[0]![0];
    expect(next.light).toBe(72);
    render(next);
    expect(element(".option.is-selected").getAttribute("data-guide")).toBe("option-2");
    expect(element('[data-guide="option-aside-2"]').textContent).toBe(aside);
  });
});

describe("options the house cannot give", () => {
  it("adds a leave at an angle when nothing can be brought back, keeping the others disabled", () => {
    const { onCommit } = mount(4, princeFor(4), () => {});
    expect(element('[data-guide="option-1"]').hasAttribute("disabled")).toBe(true);
    expect(element('[data-guide="option-3"]').textContent).toBe("iii.Go on your way.Leave");
    click('[data-guide="option-3"]');
    expect(onCommit.mock.calls[0]![0].encounter.resolved).toBe(true);
  });

  it("keeps the planet's colour when low Health disables its joy option", () => {
    const colouredName = () => [...element('[data-guide="option-aside-2"]').querySelectorAll("span")]
      .find((span) => span.textContent === "Jupiter")!.style.color;
    mount(11);
    expect(element('[data-guide="option-2"]').hasAttribute("disabled")).toBe(false);
    const colour = colouredName();
    expect(colour).not.toBe("");
    mount(11, princeFor(11), (run, prince) => { injure(run, prince); run.state.Jupiter.tension = 12; });
    expect(element('[data-guide="option-2"]').hasAttribute("disabled")).toBe(true);
    expect(element('[data-guide="option-aside-2"]').textContent).toBe("Jupiter's Joy · Expend 96 Light · Heal 24 on each planet");
    expect(colouredName()).toBe(colour);
  });
});

describe("narrative Resolve previews", () => {
  it.each([false, true])("shows final capacity and Resolve before a max Health gain commits (Saturn in the house: %s)", (eased) => {
    const prince = princeFor(12, "Capricorn");
    if (eased) Object.assign(prince.chart.planets.Saturn, { sign: "Capricorn", dignity: "Domicile" });
    const { run, onCommit, render } = mount(12, prince);
    const taken = eased ? 12 : 24;
    const resolve = getEffectiveStatsFromPlacement(prince.chart.planets.Moon).resolve;
    const remaining = resolve - run.state.Moon.tension;
    const arc = () => element('[data-guide="arc-self-moon"]');
    const trackBefore = arc().firstElementChild!.getAttribute("d");
    click('[data-guide="option-1"]');
    focus('[data-guide="planet-self-moon"]');
    expect(element(".ps-ratio").textContent).toBe(`Health${remaining}/${resolve}→ ${remaining + 12 - taken}/${resolve + 12}`);
    expect(arc().firstElementChild!.getAttribute("d")).not.toBe(trackBefore);
    // The arc marks a change in what the planet has left.
    expect(arc().querySelector(".arc-diff") !== null).toBe(!eased);
    choose("moon");
    const next = onCommit.mock.calls[0]![0];
    expect(next.gains.Moon.resolve).toBe(12);
    expect(next.state.Moon.tension).toBe(run.state.Moon.tension + taken);
    render(next);
    expect(arc().querySelector(".arc-diff")).toBeNull();
  });
});
