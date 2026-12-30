import { PlayerChartLayout } from "@/components/PlayerChartLayout";
import { Chart } from "@/components/Chart";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EncounterRelationalScreen } from "@/screens/EncounterRelational";
import { PLANET_GLOSS } from "@/copy/exposition";
import { ENCOUNTER_RULES } from "@/copy/interface";
import { beginRelationalEncounter, encounterRuler } from "@/game/encounter";
import { beginRun } from "@/game/run";
import { resolveTurn } from "@/game/turn";
import { getEffectiveStats, getEffectiveStatsFromPlacement } from "@/game/relational";
import { playUISound } from "@/audio/engine";
import { timings } from "@/svg/timings";
import { NEUTRAL, VALENCE_COLOR } from "@/svg/palette";
import type { PlanetName, Polarity, SignName } from "@/game/types";
import { createStubPrince } from "./fixtures";

vi.hoisted(() => { HTMLCanvasElement.prototype.getContext = () => null; });
vi.mock("@/audio/engine", () => ({ setTheme: vi.fn(), playStrike: vi.fn(), playCombust: vi.fn(), playUISound: vi.fn() }));

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  vi.clearAllMocks();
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
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const moon = '[data-guide="planet-self-moon"]';
const mars = '[data-guide="planet-self-mars"]';
const testimony = '[data-guide="action-testimony"]';
const affliction = '[data-guide="action-affliction"]';
const otherIncoming = '[data-guide="chart-other"] [data-guide="incoming"]';
const get = (selector: string) => {
  const element = document.querySelector(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
};
const click = (selector: string) => act(() => get(selector).dispatchEvent(new MouseEvent("click", { bubbles: true })));
const studyText = () => get('.ps-description > [aria-hidden="false"]').textContent;
const focus = (selector: string) => act(() => {
  const element = get(selector);
  (element.closest('[role="button"]') as HTMLElement | null ?? element as HTMLElement).focus();
});
const hover = (selector: string) => act(() => get(selector).dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
const leave = (selector: string) => act(() => get(selector).dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: document.body })));

function setup(devAnimationControls = false) {
  const prince = createStubPrince();
  const run = beginRun(42);
  const encounter = beginRelationalEncounter({ run, opponentSeed: 99, lifetimeRelationalEncounterCount: prince.numRelationalEncounters });
  encounter.sequence = ["Moon", "Mars"];
  encounter.opponentActions = ["Affliction", "Testimony"];
  encounter.opponentState.Moon.tension = 12;
  run.encounter = encounter;
  const onCommitTurn = vi.fn((planet: PlanetName, verb: Polarity, rng: () => number) =>
    resolveTurn(run, prince.chart, planet, verb, rng));
  const render = () => act(() => root.render(<PlayerChartLayout className="relational" chart={prince.chart} unlockedPlanets={[]}>
      <EncounterRelationalScreen prince={prince} run={run} encounter={encounter}
    onCommitTurn={onCommitTurn} onClearEncounter={vi.fn()} devUnlockAll={false} devAnimationControls={devAnimationControls} />
    </PlayerChartLayout>));
  render();
  return { prince, run, encounter, onCommitTurn, render };
}

// The Moon's 24 Damage heals their Mars for 6 through a square if their Moon survives.
function setupSquare(sign: SignName, health: number) {
  const game = setup();
  const { prince, encounter } = game;
  const self = prince.chart.planets;
  self.Moon.sign = "Aries";
  self.Mars.sign = "Taurus";
  self.Moon.base.affliction = 24;
  self.Moon.buffs.affliction = 0;
  // The Moon has the least Health before receiving the Other's Heal.
  game.run.state.Moon.tension = getEffectiveStats(prince.chart, "Moon").resolve - 12;
  encounter.roster = ["Moon", "Mars"];
  encounter.opponentActions[0] = "Testimony";
  encounter.opponentChart.ascendantSign = sign;
  encounter.opponentChart.planets.Moon.sign = "Aries";
  encounter.opponentChart.planets.Mars.sign = "Cancer";
  encounter.opponentState.Moon.tension = getEffectiveStats(encounter.opponentChart, "Moon").resolve - health;
  encounter.opponentState.Mars.tension = 12;
  game.render();
  return game;
}

describe("encounter interactions", () => {
  it("marks fortunate planets before selection and distinguishes the temporary bonus from run gains", () => {
    const { prince, run, encounter, render } = setup();
    encounter.fortunate = ["Moon"];
    encounter.opponentChart.planets.Mars.fortunate = "relational";
    run.gains.Moon.testimony = 24;
    render();
    const { testimony: healing, affliction: damage, resolve, luck } = getEffectiveStats(prince.chart, "Moon");
    const mark = get(moon).closest('[role="button"]')!;
    expect(mark.getAttribute("aria-description")).toBe("Fortune · +12 Healing +12 Damage");
    expect(get('[data-guide="chart-self"]').querySelectorAll("g[aria-description]")).toHaveLength(1);
    click(moon);
    const fortune = get('.ps-stats [title="Fortune"] svg').getAttribute("stroke");
    expect(get(moon).getAttribute("stroke")).toBe(fortune);
    expect(get('[data-guide="planet-other-mars"]').getAttribute("stroke")).toBe(fortune);
    expect(mark.querySelector("text")?.getAttribute("fill")).toBe(fortune);
    expect(mark.querySelector("text")?.hasAttribute("stroke")).toBe(false);
    expect(get("#v2-halo-Fortune stop").getAttribute("stop-color")).toBe(fortune);
    expect([...get(".ps-actions").querySelectorAll("button")].map(el => el.textContent)).toEqual([
      `Heal ${healing + 24 + 12}`, `Damage ${damage + 12}`,
    ]);
    expect(get(".ps-health").textContent).toBe(`Health ${resolve}`);
    expect([...get(".ps-stats").querySelectorAll(".ps-value")].map(el => el.textContent)).toEqual([
      `Healing ${healing + 24} +12`, `Damage ${damage} +12`, `Stamina ${resolve}`, `Fortune ${luck}`,
    ]);
    click('[aria-label="Study Moon"]');
    expect(get(".ps-health").textContent).toBe(`Health ${resolve}`);
    expect(get(".ps-table th:nth-last-child(2)").textContent).toBe("Fortune");
    const row = get('[aria-label="Explain Healing"]').closest("tr")!;
    expect([...row.cells].slice(-3).map(cell => cell.textContent)).toEqual(["24", "12", String(healing + 24 + 12)]);
    click('[aria-label="Explain Run Healing 24"]');
    expect(studyText()).toBe("The Moon has gained 24 Healing this run.");
    click('[aria-label="Explain Fortune Healing 12"]');
    expect(studyText()).toBe("Fortune adds 12 Healing for this encounter.");
    click('[aria-label="Explain Fortune Healing 12"]');
    expect(studyText()).toBe(PLANET_GLOSS.Moon);
  });

  it("replaces the planet description with a stat explanation until deselected", () => {
    setup();
    click(moon);
    click('[aria-label="Study Moon"]');
    expect(studyText()).toBe(PLANET_GLOSS.Moon);
    click('[aria-label="Explain Fortune"]');
    expect(studyText()).toBe("Fortune sets the chance of a bonus to Healing and Damage.");
    click('[aria-label="Explain Fortune"]');
    expect(studyText()).toBe(PLANET_GLOSS.Moon);
  });

  it("restores the planet description from the title without closing the study table", () => {
    setup();
    click('[data-guide="planet-self-venus"]');
    click('[aria-label="Study Venus"]');
    click('[aria-label="Explain Healing"]');
    expect(get(".ps-epithet").textContent).toBe("THE LOVER");
    click(".ps-epithet");
    expect(studyText()).toBe(PLANET_GLOSS.Venus);
    expect(get('[aria-label="Explain Healing"]').getAttribute("aria-expanded")).toBe("false");
    expect(get('[aria-label="Study Venus"]').getAttribute("aria-expanded")).toBe("true");
  });

  it("explains all three columns even when Run is empty", () => {
    setup();
    click(moon);
    click('[aria-label="Study Moon"]');
    const runColumn = get('[aria-label="Explain Run"]').closest("th")!.cellIndex;
    const rows = get(".ps-table").querySelectorAll("tbody tr");
    expect([...rows].map(row => row.children[runColumn]!.textContent)).toEqual(["", "", "", ""]);
    expect([...rows].some(row => row.children[runColumn]!.querySelector("button"))).toBe(false);
    click('[aria-label="Explain Healing"]');
    click('[aria-label="Explain Base"]');
    expect(get('[aria-label="Explain Healing"]').getAttribute("aria-expanded")).toBe("false");
    expect(studyText()).toContain("every chart");
    click('[aria-label="Explain Place"]');
    expect(studyText()).toContain("sign and sect");
    click('[aria-label="Explain Run"]');
    expect(studyText()).toContain("house");
  });

  it("explains the Other's Run column as map bonuses", () => {
    setup();
    click('[data-guide="planet-other-moon"]');
    click('[aria-label="Study Moon"]');
    click('[aria-label="Explain Run"]');
    expect(studyText()).toContain("map");
    click(".ps-epithet");
    expect(studyText()).toBe(PLANET_GLOSS.Moon);
  });

  it("keeps the selected planet and shared actions when switching to the mobile layout", () => {
    let mobile = false;
    const listeners = new Set<() => void>();
    vi.stubGlobal("matchMedia", () => ({
      get matches() { return mobile; },
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    }));
    const { onCommitTurn } = setup();
    click(moon);
    expect(get(testimony).closest("foreignObject")).not.toBeNull();
    expect(container.querySelector(".planet-hit-area")).toBeNull();
    act(() => { mobile = true; listeners.forEach((resize) => resize()); });
    expect(get(testimony).closest("foreignObject")).toBeNull();
    expect(get(testimony).closest(".ps-mobile")).not.toBeNull();
    expect(get(moon).closest('[role="button"]')?.getAttribute("aria-pressed")).toBe("true");
    click('.chart-layout-chart g[aria-label="Mars"] .planet-hit-area');
    expect(get(".ps-mobile .ps-name").textContent).toContain("MARS");
    click(testimony);
    expect(onCommitTurn).toHaveBeenCalledTimes(1);
    expect(onCommitTurn.mock.calls[0]?.slice(0, 2)).toEqual(["Mars", "Testimony"]);
  });

  it("enlarges mobile planet targets without overlapping their neighbors", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    setup();
    const circles = Array.from(container.querySelectorAll(".chart-layout-chart .planet-hit-area"));
    const targets = circles.map((circle) => {
      const [x, y] = circle.parentElement!.getAttribute("transform")!.match(/-?\d+(?:\.\d+)?/g)!.map(Number);
      return { x: x!, y: y!, radius: Number(circle.getAttribute("r")) };
    });
    expect(targets.length).toBeGreaterThan(1);
    for (const target of targets) {
      expect(target.radius).toBeGreaterThan(24);
      for (const other of targets) {
        if (other === target) continue;
        expect(target.radius + other.radius).toBeLessThan(Math.hypot(target.x - other.x, target.y - other.y));
      }
    }
  });

  it("states the ruler's rule", () => {
    const { encounter } = setup();
    const ruler = encounterRuler(encounter);
    const { lead, rule } = ENCOUNTER_RULES[ruler];
    expect(get(".relational-rule").textContent).toBe(`${lead} ${rule}`);
  });

  it("only lets planets with Health act", () => {
    const { run, prince, render, onCommitTurn } = setup();
    run.state.Moon.tension = getEffectiveStats(prince.chart, "Moon").resolve;
    render();
    expect(get(moon).closest('[role="button"]')).toBeNull();
    click(moon);
    expect(container.querySelector(testimony)).toBeNull();
    click(mars);
    click(testimony);
    expect(onCommitTurn).toHaveBeenCalledExactlyOnceWith("Mars", "Testimony", expect.any(Function));
  });

  it("returns to the same turn after a temporary dev animation", () => {
    const { run, encounter, onCommitTurn } = setup(true);
    const committed = structuredClone({ self: run.state, other: encounter.opponentState });
    click(".anim-console-header");
    click(".anim-console-btn.is-primary");
    act(() => vi.runAllTimers());
    expect({ self: run.state, other: encounter.opponentState }).toEqual(committed);
    expect(encounter.turnIndex).toBe(0);
    expect(onCommitTurn).not.toHaveBeenCalled();
    click(moon);
    expect(container.querySelector(testimony)).not.toBeNull();
  });

  it("fits all eight rings for a 96-point move", () => {
    act(() => root.render(<Chart chart={createStubPrince().chart} incoming={{ verb: "Testimony", amount: 96 }} />));
    const rings = get('[data-guide="incoming"]').querySelectorAll(".invite-ring circle");
    expect(rings).toHaveLength(8);
    for (const ring of rings) expect(Number(ring.getAttribute("r"))).toBeGreaterThan(0);
  });

  it("previews exact effects on hover/focus and restores a focused action when the pointer leaves", () => {
    const { prince, run, render, onCommitTurn } = setup();
    // Give the Moon enough Health to answer the incoming hit.
    run.gains = { ...run.gains, Moon: { ...run.gains.Moon, resolve: 36 } };
    render();
    hover(moon);
    expect(get('[data-guide="chart-self"] .ps-name').textContent).toContain("MOON");
    expect(container.querySelector(".ps-actions")).toBeNull();
    leave(moon);
    expect(container.querySelector(".ps-card")).toBeNull();

    focus(moon);
    const loss = get('[data-guide="arc-self-moon"] .arc-diff');
    expect(loss.querySelector("circle")).toBeNull();
    expect(get('[data-guide="chart-self"] .ps-name').textContent).toContain("MOON");
    hover(mars);
    expect(get('[data-guide="chart-self"] .ps-name').textContent).toContain("MARS");
    leave(mars);
    expect(get('[data-guide="chart-self"] .ps-name').textContent).toContain("MOON");
    expect(container.querySelector(".ps-actions")).toBeNull();
    expect(container.querySelector(otherIncoming)).toBeNull();

    click(moon);
    hover(mars);
    focus(mars);
    expect(get('[data-guide="chart-self"] .ps-name').textContent).toContain("MOON");
    expect(container.querySelector(testimony)).not.toBeNull();
    expect(container.querySelector(affliction)).not.toBeNull();
    leave(mars);
    expect(get('[data-guide="chart-self"] .ps-name').textContent).toContain("MOON");
    hover(affliction);
    focus(testimony);
    expect(get(testimony).classList.contains("is-previewed")).toBe(true);
    const expected = resolveTurn(run, prince.chart, "Moon", "Testimony", () => 0)!;
    expect(get(".light-readout-delta").textContent).toBe(`+${expected.log.lightGain}`);
    expect(get(otherIncoming).querySelectorAll(".invite-ring circle").length)
      .toBe(getEffectiveStats(prince.chart, "Moon").testimony / 12);
    hover(affliction);
    expect(get(affliction).classList.contains("is-previewed")).toBe(true);
    leave(affliction);
    expect(get(testimony).classList.contains("is-previewed")).toBe(true);
    expect(get(".light-readout-delta").textContent).toBe(`+${expected.log.lightGain}`);
    act(() => (get(testimony) as HTMLElement).blur());
    expect(container.querySelector(otherIncoming)).toBeNull();
    expect(container.querySelector(".light-readout-delta")).toBeNull();
    expect(onCommitTurn).not.toHaveBeenCalled();
  });

  it("shows no amount on their chart from a planet their Damage combusts first", () => {
    const { prince, run, render } = setup();
    // Their Moon damages first, and your Moon is one point from combusting.
    run.state.Moon.tension = getEffectiveStatsFromPlacement(prince.chart.planets.Moon).resolve - 1;
    render();
    click(moon);
    focus(testimony);
    expect(get(testimony).classList.contains("is-previewed")).toBe(true);
    expect(container.querySelector('[data-guide="arc-self-moon"] .arc-diff circle')).not.toBeNull();
    expect(container.querySelector(otherIncoming)).toBeNull();
  });

  it("shows one neutral ring while inspecting the other chart and restores its announced actor on dismissal", () => {
    const { onCommitTurn } = setup();
    const other = '[data-guide="chart-other"]';
    const ring = () => get(`${other} circle.invite-ring`);
    const actor = get(`${other} [data-guide="planet-other-moon"]`).closest('[role="button"]')!;
    const inspected = get(`${other} [data-guide="planet-other-mars"]`).closest('[role="button"]')!;
    expect(actor.contains(ring())).toBe(true);
    expect(ring().getAttribute("stroke")).toBe(VALENCE_COLOR.Affliction);

    click(`${other} [data-guide="planet-other-mars"]`);
    expect(container.querySelectorAll(`${other} circle.invite-ring`)).toHaveLength(1);
    expect(inspected.contains(ring())).toBe(true);
    expect(ring().getAttribute("stroke")).toBe(NEUTRAL.mist);
    expect(get(`${other} .ps-name`).textContent).toContain("MARS");

    click(`${other} [data-guide="planet-other-mars"]`);
    expect(container.querySelectorAll(`${other} circle.invite-ring`)).toHaveLength(1);
    expect(actor.contains(ring())).toBe(true);
    expect(ring().getAttribute("stroke")).toBe(VALENCE_COLOR.Affliction);
    expect(container.querySelector(`${other} .ps-card`)).toBeNull();
    expect(onCommitTurn).not.toHaveBeenCalled();
  });

  it("commits the activated verb once even when another verb is being previewed", () => {
    const { onCommitTurn } = setup();
    click(moon);
    hover(affliction);
    click(testimony);
    expect(onCommitTurn).toHaveBeenCalledExactlyOnceWith("Moon", "Testimony", expect.any(Function));
    expect(onCommitTurn.mock.results[0]?.value?.log.playerValence).toBe("Testimony");
    expect(container.querySelector(".ps-actions")).toBeNull();
    expect(vi.mocked(playUISound).mock.calls.filter(([cue]) => cue === "commit")).toHaveLength(1);
    click(".relational");
    expect(onCommitTurn).toHaveBeenCalledTimes(1);
  });

  it("clears action previews on planet, study, and turn changes", () => {
    const { encounter, render, onCommitTurn } = setup();
    click(moon);
    hover(affliction);
    click(mars);
    expect(container.querySelector(".light-readout-delta")).toBeNull();
    hover(testimony);
    click('[aria-label="Study Mars"]');
    expect(container.querySelector(".light-readout-delta")).toBeNull();
    click('[aria-label="Study Mars"]');
    hover(testimony);
    encounter.turnIndex = 1;
    render();
    expect(container.querySelector(".light-readout-delta")).toBeNull();
    expect(onCommitTurn).not.toHaveBeenCalled();
  });

  it("leaves the selection and study as they stand when the guide opens and closes, and commits through it", () => {
    const { onCommitTurn } = setup();
    click(moon);
    click('[aria-label="Study Moon"]');
    click('[aria-label="Study this encounter"]');
    expect(get('[aria-label="Study Moon"]').getAttribute("aria-expanded")).toBe("true");
    click(".guide-close");
    expect(get('[aria-label="Study Moon"]').getAttribute("aria-expanded")).toBe("true");
    click('[aria-label="Study Moon"]');
    click('[aria-label="Study this encounter"]');
    expect(container.querySelector(".ps-action.is-previewed")).toBeNull();
    click(affliction);
    expect(onCommitTurn).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["Aries", 36, 24], ["Taurus", 36, 6], ["Cancer", 36, 30], ["Leo", 36, 0], ["Capricorn", 24, 36],
  ] as const)("previews the award and applies it once on the last hit (%s rising, %i Health)", (sign, health, gain) => {
    const { run, render } = setupSquare(sign, health);
    run.light = 36;
    render();
    click(moon);
    hover(affliction);
    expect(get(".light-readout-delta").textContent).toBe(`+${gain}`);
    click(affliction);

    const t = timings().turn;
    const otherStart = t.primaryDelay + t.primaryGlowClear + t.interPhasePause;
    const lastHit = otherStart + (health === 24 ? t.primaryDelay : t.propagationStart + t.propagationApplyOffset);
    act(() => vi.advanceTimersByTime(lastHit - 1));
    expect(get(".light-readout-n").textContent).toBe("36");
    expect(container.querySelector(".light-readout-flash")).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(get(".light-readout-n").textContent).toBe(String(36 + gain));
    expect(!!container.querySelector(".light-readout-flash")).toBe(gain > 0);
  });
});
