import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PlayerChartLayout } from "@/components/PlayerChartLayout";
import { PLANETS } from "@/game/data";
import { getEffectiveStats } from "@/game/relational";
import { beginRun } from "@/game/run";
import { Crossing } from "@/screens/Crossing";
import { LIGHT_COLOR } from "@/svg/palette";
import { createStubPrince } from "./fixtures";

vi.mock("@/audio/engine", () => ({ playUISound: vi.fn() }));
vi.hoisted(() => { HTMLCanvasElement.prototype.getContext = () => null; });

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});

function mount(map = 3) {
  const prince = createStubPrince();
  const run = { ...beginRun(42), mapsCompleted: map - 1, light: 312 };
  run.state.Moon.tension = 12;
  run.gains.Moon.affliction = 12;
  run.gains.Moon.luck = 12;
  run.state.Venus.tension = getEffectiveStats(prince.chart, "Venus").resolve;
  run.gains.Venus.testimony = 12;
  const onContinue = vi.fn();
  act(() => root.render(
    <PlayerChartLayout chart={prince.chart} className="crossing" unlockedPlanets={PLANETS}>
      <Crossing prince={prince} arrival={run} planets={PLANETS} onContinue={onContinue} />
    </PlayerChartLayout>
  ));
  return { run, onContinue, prince };
}
const button = (label: string) => [...container.querySelectorAll("button")].find((el) => el.textContent?.includes(label))!;
const click = (label: string) => act(() => button(label).click());
const select = (planet: string) => act(() => container.querySelector(`[data-guide="planet-self-${planet}"]`)!
  .dispatchEvent(new MouseEvent("click", { bubbles: true })));

it("clears the planet and its preview without undoing trades when clicking away or toggling the planet", () => {
  const { onContinue } = mount();
  click("−12 Damage");
  act(() => button("Health").focus());
  expect(container.querySelector(".ps-health .ps-preview")).not.toBeNull();
  act(() => container.querySelector(".chart-svg")!.dispatchEvent(new MouseEvent("click", { bubbles: true })));
  expect(container.querySelector(".ps-card")).toBeNull();
  expect(container.querySelector(".arc-diff")).toBeNull();
  expect(container.querySelectorAll(".option:disabled")).toHaveLength(5);
  expect(button("Reset all").disabled).toBe(false);
  select("moon");
  expect(button("Health").disabled).toBe(false);
  expect(button("−12 Fortune").disabled).toBe(true);
  select("moon");
  expect(container.querySelector(".ps-card")).toBeNull();
  click("Continue");
  expect(onContinue.mock.lastCall![0].light).toBe(324);
});

it("stages trades across planets and repeated restoration until Continue", () => {
  const { run, onContinue, prince } = mount();
  const original = structuredClone(run);
  expect([...container.querySelectorAll(".option-text")].map((el) => el.textContent)).toEqual([
    "+12 Health", "−12 Healing", "−12 Damage", "−12 Stamina", "−12 Fortune",
  ]);
  expect(button("Health").textContent).toContain("−72 Light");
  expect(button("−12 Damage").textContent).toContain("+12 Light");
  const damage = getEffectiveStats(prince.chart, "Moon").affliction;
  act(() => button("−12 Damage").focus());
  expect(container.querySelector(".ps-stats .is-changing")?.textContent).toBe(`Damage ${damage + 12} −12`);
  expect(container.querySelector(".ps-health .ps-preview")).toBeNull();
  click("−12 Damage");
  expect(container.querySelector('.ps-stats [title="Damage"]')?.closest(".ps-value")?.textContent).toBe(`Damage ${damage}`);
  expect(container.querySelector<HTMLElement>(".light-readout-v")?.style.getPropertyValue("--flash-color")).toBe(LIGHT_COLOR);
  expect(button("−12 Fortune").disabled).toBe(true);
  act(() => button("Health").focus());
  expect(container.querySelector(".ps-health .ps-preview")).not.toBeNull();
  select("venus");
  expect(container.querySelector(".ps-preview")).toBeNull();
  expect(button("−12 Healing").disabled).toBe(true);
  act(() => button("Health").focus());
  expect(container.querySelector(".ps-health")?.textContent).toBe("Health 0 +24");
  expect(container.querySelector(".light-readout-delta")).toBeNull();
  click("Health");
  expect(container.querySelector(".ps-health")?.textContent).toBe("Health 24");
  click("Health");
  expect(button("Health").disabled).toBe(true);
  click("−12 Healing");
  expect(container.querySelector(".crossing-heading p")).not.toBeNull();
  expect(container.querySelector(".light-readout-n")?.textContent).toBe("192");
  expect(run).toEqual(original);
  expect(onContinue).not.toHaveBeenCalled();
  click("Continue");
  expect(onContinue).toHaveBeenCalledOnce();
  expect(onContinue.mock.lastCall![0]).toMatchObject({
    light: 192, gains: { Moon: { affliction: 0 }, Venus: { testimony: 0 } },
    state: { Venus: { tension: 0 } },
  });
});

it("resets all planets, trades and projections while keeping the selected planet", () => {
  const { run, onContinue } = mount();
  expect(button("Reset all").disabled).toBe(true);
  click("−12 Damage");
  select("venus");
  click("Health");
  click("−12 Healing");
  expect(container.querySelector(".light-readout-n")?.textContent).toBe("264");
  act(() => button("Health").focus());
  expect(container.querySelector(".ps-health .ps-preview")).not.toBeNull();
  click("Reset all");
  expect(button("Reset all").disabled).toBe(true);
  expect(container.querySelector(".ps-name")?.textContent).toContain("VENUS");
  expect(container.querySelector(".ps-health")?.textContent).toBe("Health 0");
  expect(container.querySelector(".ps-preview")).toBeNull();
  expect(container.querySelector(".light-readout-n")?.textContent).toBe("312");
  select("moon");
  expect(button("−12 Damage").disabled).toBe(false);
  expect(onContinue).not.toHaveBeenCalled();
  click("Continue");
  expect(onContinue).toHaveBeenCalledWith(run);
});

it("keeps Release all in place and lets the player reset it before continuing", () => {
  const { run, onContinue } = mount(7);
  expect(container.querySelector(".crossing-heading p")).toBeNull();
  expect(button("Reset all").disabled).toBe(true);
  expect(container.querySelectorAll(".narrative-options .option")).toHaveLength(1);
  expect(button("Release all").textContent).toContain("+36 Light");
  expect(button("Continue").disabled).toBe(true);
  act(() => button("Release all").focus());
  expect([...container.querySelectorAll(".ps-stats .is-changing")].map(el => el.textContent)).toEqual([
    expect.stringMatching(/^Damage \d+ −12$/), expect.stringMatching(/^Fortune \d+ −12$/),
  ]);
  expect(container.querySelector(".light-readout-delta")).toBeNull();
  click("Release all");
  expect(container.querySelector(".light-readout-n")?.textContent).toBe("348");
  expect(button("Release all").disabled).toBe(true);
  expect(button("Release all").textContent).toContain("+36 Light");
  expect(button("Reset all").disabled).toBe(false);
  expect(button("Continue").disabled).toBe(false);
  click("Reset all");
  expect(container.querySelector(".light-readout-n")?.textContent).toBe("312");
  expect(button("Reset all").disabled).toBe(true);
  expect(button("Release all").disabled).toBe(false);
  expect(button("Continue").disabled).toBe(true);
  click("Release all");
  expect(run.light).toBe(312);
  expect(onContinue).not.toHaveBeenCalled();
  click("Continue");
  expect(onContinue).toHaveBeenCalledOnce();
  expect(onContinue.mock.lastCall![0].light).toBe(348);
});
