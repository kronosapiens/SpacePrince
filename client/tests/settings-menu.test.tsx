import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SettingsMenu } from "@/components/SettingsMenu";
import { DevChrome } from "@/components/DevChrome";
import { PrinceStoreProvider } from "@/state/PrinceStore";
import { loadPrince, savePrince } from "@/state/prince";
import { getMusicVolume, getSoundVolume, setMusicVolume, setSoundVolume } from "@/audio/engine";
import { createStubPrince } from "./fixtures";
import { beginRun } from "@/game/run";
import { MARK, achievementBit } from "@/data/achievements";
import { ACHIEVEMENT_SLOTS } from "@/svg/prince-style";

vi.hoisted(() => { HTMLCanvasElement.prototype.getContext = () => null; });

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
  localStorage.clear();
  setMusicVolume(1);
  setSoundVolume(1);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  localStorage.clear();
  vi.unstubAllGlobals();
});

function get<T extends HTMLElement = HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}
const click = (selector: string) => act(() => get(selector).click());
const clickMark = (name: string) => act(() => get(`.prince-modal [role="button"][aria-label="${name}"]`)
  .dispatchEvent(new MouseEvent("click", { bubbles: true })));
const menuButton = (label: string) =>
  Array.from(document.querySelectorAll<HTMLButtonElement>(".settings-menu-button")).find((b) => b.textContent === label)!;
const inspect = () => act(() => menuButton("Inspect Prince").click());
function LocationProbe() {
  return <span data-location>{useLocation().pathname}</span>;
}

function mount() {
  act(() => root.render(<PrinceStoreProvider><SettingsMenu /></PrinceStoreProvider>));
  const trigger = get('[aria-label="Open settings"]');
  trigger.focus();
  click('[aria-label="Open settings"]');
  return trigger;
}

describe("settings menu", () => {
  it.each(["/", "/play"])("re-rolls the Prince inside its preview from %s without navigating or closing it", (path) => {
    const prince = createStubPrince({ numRelationalEncounters: 4 });
    prince.runs = [beginRun(prince.chart, 1, 4)];
    savePrince(prince);
    act(() => root.render(
      <MemoryRouter initialEntries={[path]}>
        <PrinceStoreProvider>
          <SettingsMenu />
          <DevChrome />
          <LocationProbe />
        </PrinceStoreProvider>
      </MemoryRouter>,
    ));
    click('[aria-label="Open settings"]');
    inspect();
    const preview = get(".prince-modal");

    act(() => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "r", bubbles: true })));

    const rerolled = loadPrince()!;
    expect(rerolled.id).not.toBe(prince.id);
    expect(rerolled.numRelationalEncounters).toBe(prince.numRelationalEncounters);
    expect(get(".prince-modal")).toBe(preview);
    expect(get("[data-location]").textContent).toBe(path);
    expect(preview.querySelectorAll('[aria-label="Past runs"] > g')).toHaveLength(rerolled.runs.length - 1);
  });

  it("adjusts independent saved audio levels and reflects changes made outside the menu", () => {
    mount();
    const adjust = (label: string, value: number) => act(() => {
      const input = get(`input[aria-label="${label} volume"]`);
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, String(value));
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    adjust("Sound", 40);
    adjust("Music", 0);
    expect(getSoundVolume()).toBe(0.4);
    expect(getMusicVolume()).toBe(0);
    expect(JSON.parse(localStorage.getItem("sp:audio:v1")!)).toEqual({ sound: 0.4, music: 0 });
    click('[aria-label="Close settings"]');
    click('[aria-label="Open settings"]');
    expect(get<HTMLInputElement>('[aria-label="Sound volume"]').value).toBe("40");
    expect(get<HTMLInputElement>('[aria-label="Music volume"]').value).toBe("0");
    act(() => setMusicVolume(0.6));
    expect(get<HTMLInputElement>('[aria-label="Music volume"]').value).toBe("60");
  });

  it("inspects and dismisses the saved Prince without changing it", () => {
    const prince = createStubPrince();
    savePrince(prince);
    const trigger = mount();
    inspect();
    const dialog = get('[role="dialog"]');
    expect(dialog.getAttribute("aria-label")).toBe("Prince");
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1);
    expect(dialog.querySelector(".chart-svg")?.getAttribute("aria-label")).toBe(`${prince.chart.name} natal chart`);
    const marks = dialog.querySelectorAll<SVGGElement>('[aria-label="Achievements"] [role="button"]');
    expect(marks).toHaveLength(ACHIEVEMENT_SLOTS.length);
    expect(dialog.textContent).not.toContain("Complete your first map.");
    clickMark("First Steps");
    expect(get(".achievement-modal").textContent).toContain("Milestones · Unearned");
    expect(get(".achievement-modal").textContent).toContain("Complete your first map.");
    act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(document.querySelector(".achievement-modal")).toBeNull();
    expect(document.activeElement).toBe(marks[0]);
    const hidden = marks[MARK.treeOfLife - 1]!;
    act(() => {
      hidden.focus();
      hidden.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    expect(get(".achievement-modal").textContent).toContain("???");
    expect(get(".achievement-modal").textContent).not.toContain("The Tree of Life");
    expect(get(".achievement-modal").textContent).not.toContain("Sephiroth");
    click(".achievement-modal .info-card-close");
    expect(document.activeElement).toBe(hidden);
    click('[aria-label="Close prince"]');
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    click('[aria-label="Open settings"]');
    expect(get('[role="dialog"]').getAttribute("aria-label")).toBe("Settings");
    act(() => document.body.dispatchEvent(new Event("pointerdown", { bubbles: true })));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(loadPrince()).toEqual(prince);
  });

  it("reveals earned marks including the hidden one and lists the stats grown this run", () => {
    const prince = createStubPrince({ numRelationalEncounters: 1, achievements: achievementBit(MARK.treeOfLife) });
    const run = beginRun(prince.chart, 42, prince.numRelationalEncounters);
    run.achievementProgress = {
      houses: [2, 6], joys: [], rulers: [], grown: { Mercury: ["affliction", "resolve"] },
      conquered: 0, spentLight: false, choseDamage: false, lastEmber: "waiting", voices: [], actors: [],
    };
    prince.runs = [run];
    savePrince(prince);
    mount();
    inspect();
    expect(document.querySelectorAll('[aria-label="Achievements"] > g > g')).toHaveLength(1);
    clickMark("The Tree of Life");
    expect(get(".achievement-modal .earned").textContent).toContain("The Tree of Life");
    expect(get(".achievement-modal .earned").textContent).toContain("Sephiroth");
    click(".achievement-modal .info-card-close");
    clickMark("The Philosopher’s Stone");
    expect(get(".achievement-progress").textContent).toContain("Mercury · Damage, Health");
  });

  it("opens the codex without a Prince and follows index and related-term links", () => {
    mount();
    act(() => menuButton("Astral Codex").click());
    const dialog = get('[role="dialog"]');
    expect(dialog.getAttribute("aria-label")).toBe("Astral Codex");
    const term = (selector: string, label: string) =>
      Array.from(dialog.querySelectorAll<HTMLButtonElement>(selector)).find((b) => b.textContent === label)!;
    act(() => term(".codex-index-term", "Aspect").click());
    expect(get(".codex-entry h2").textContent).toBe("Aspect");
    act(() => term(".codex-see-term", "Aversion").click());
    expect(get(".codex-entry h2").textContent).toBe("Aversion");
    expect(term(".codex-index-term", "Aversion").getAttribute("aria-current")).toBe("true");
  });

  it("dismisses the dropdown with Escape and the gear, with inspection disabled before creation", () => {
    const trigger = mount();
    expect(menuButton("Inspect Prince").disabled).toBe(true);
    const escapeBehind = vi.fn();
    window.addEventListener("keydown", escapeBehind);
    try {
      const key = (value: string) => act(() => {
        document.activeElement?.dispatchEvent(new KeyboardEvent("keydown", { key: value, bubbles: true, cancelable: true }));
      });
      expect(get('[role="dialog"]').getAttribute("aria-modal")).toBeNull();
      key("Escape");
      expect(escapeBehind).not.toHaveBeenCalled();
      expect(document.querySelector('[role="dialog"]')).toBeNull();
      expect(document.activeElement).toBe(trigger);
      click('[aria-label="Open settings"]');
      click('[aria-label="Close settings"]');
      expect(document.querySelector('[role="dialog"]')).toBeNull();
    } finally {
      window.removeEventListener("keydown", escapeBehind);
    }
  });
});
