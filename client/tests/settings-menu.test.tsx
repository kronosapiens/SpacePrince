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
import { derivePlacements } from "@/game/chart";
import { beginRun, MAPS_PER_RUN } from "@/game/run";
import { getEffectiveStats } from "@/game/relational";
import { PLANET_INTRODUCTIONS } from "@/copy/planets";
import { ACHIEVEMENTS, MARK, achievementBit } from "@/data/achievements";
import { NEUTRAL } from "@/svg/palette";
import { ACHIEVEMENT_SLOTS, ACHIEVEMENT_STYLE } from "@/svg/prince-style";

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
const clickArtwork = (name: string) => act(() => get(`.prince-modal [role="button"][aria-label="${name}"]`)
  .dispatchEvent(new MouseEvent("click", { bubbles: true })));
const menuButton = (label: string) =>
  Array.from(document.querySelectorAll<HTMLButtonElement>(".settings-menu-button")).find((b) => b.textContent === label)!;
const inspect = () => act(() => menuButton("Inspect Chart").click());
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
    prince.runs = [beginRun(1)];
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
    expect(preview.querySelectorAll('[aria-label="Past journeys"] > g')).toHaveLength(rerolled.runs.length - 1);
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
    clickArtwork("First Steps");
    expect(get(".achievement-modal").textContent).toContain("Milestones · Unearned");
    expect(get(".achievement-modal").textContent).toContain("Complete your first map.");
    act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(document.querySelector(".achievement-modal")).toBeNull();
    expect(document.activeElement).toBe(marks[0]);
    const tree = marks[MARK.treeOfLife - 1]!;
    expect(tree.getAttribute("aria-label")).toBe("The Tree of Life");
    act(() => {
      tree.focus();
      tree.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    expect(get(".achievement-modal").textContent).toContain("Exploration · Unearned");
    expect(get(".achievement-modal h2").textContent).toBe("The Tree of Life");
    expect(get(".achievement-modal").textContent).toContain("Kabbalistic tree");
    expect(get(".achievement-modal .mark-tile + g").getAttribute("color")).toBe(NEUTRAL.mist);
    click(".achievement-modal .info-card-close");
    expect(document.activeElement).toBe(tree);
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

  it("shows each star’s ending and only displays a date when the run recorded one", () => {
    const old = { ...beginRun(1), mapsCompleted: 3 };
    const node = Object.keys(old.map.rolledNodes)[0]!;
    old.map.currentNodeId = node;
    old.map.visitedNodeIds.push(node);
    old.map.rolledNodes[node] = { kind: "relational", ruler: "Saturn" };
    const date = new Date(2026, 11, 30, 23, 30);
    const latest = { ...beginRun(2), mapsCompleted: MAPS_PER_RUN, light: 1699, completedAt: date.getTime() / 1000 };
    savePrince(createStubPrince({ runs: [old, latest, beginRun(3)] }));
    mount();
    inspect();
    const stars = document.querySelectorAll<SVGGElement>('[aria-label="Past journeys"] [role="button"]');
    expect(stars).toHaveLength(2);
    const haloRadius = (element: Element) => element.querySelector("circle")!.getAttribute("r");
    clickArtwork("Journey 2 · 1699 Light");
    const card = get('.prince-star-modal[aria-label="Journey II"]');
    expect(haloRadius(card)).toBe(haloRadius(stars[1]!));
    expect(card.querySelector("time")?.textContent).toBe("December 30, 2026");
    expect(card.textContent).toContain("Light 1,699");
    expect(card.textContent).toContain("You completed all seven maps.");
    click(".prince-star-modal .info-card-close");
    expect(document.activeElement).toBe(stars[1]);

    act(() => {
      stars[0]!.focus();
      stars[0]!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    const earlier = get('.prince-star-modal[aria-label="Journey I"]');
    expect(haloRadius(earlier)).toBe(haloRadius(stars[0]!));
    expect(earlier.querySelector("time")).toBeNull();
    expect(earlier.textContent).toContain("Light 0");
    expect(earlier.textContent).toContain("Your chart went dark on Map IV under Saturn.");
    click(".prince-star-modal .prince-planet-link");
    expect(get('.prince-planet-modal[aria-label="Saturn"]')).toBeTruthy();
  });

  it("reads a revealed planet from the natal chart, including when the run has changed its stats", () => {
    const run = beginRun(42);
    run.gains.Moon.testimony = 24;
    run.state.Moon.tension = 12;
    const prince = createStubPrince({ numRelationalEncounters: 0, runs: [run] });
    savePrince(prince);
    mount();
    inspect();
    const moon = get('.prince-modal [aria-label="Moon"]');
    clickArtwork("Moon");
    const reading = get('.prince-planet-modal[aria-label="Moon"]');
    expect(reading.textContent).toContain(PLANET_INTRODUCTIONS.Moon[prince.chart.planets.Moon.sign]);
    expect(reading.querySelector(".ps-health")).toBeNull();
    const toggle = get('[aria-label="Study Moon"]');
    const name = [...reading.querySelectorAll("span")].find((span) => span.textContent === "MOON")!;
    act(() => name.click());
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    click(".prince-planet-modal .info-card-study");
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect([...reading.querySelectorAll("th[scope=col]")].map((th) => th.textContent)).toEqual(["Base", "Place", "Total"]);
    expect(reading.querySelector("tbody tr td:last-child")?.textContent).toBe(String(getEffectiveStats(prince.chart, "Moon").testimony));
    act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(document.activeElement).toBe(moon);
    expect(loadPrince()).toEqual(prince);
  });

  it("switches between a planet’s reading, placement explanations and study notes in the same space", () => {
    const prince = createStubPrince({ seed: 728231996 }); // Moon in Capricorn, third house.
    savePrince(prince);
    mount();
    inspect();
    clickArtwork("Moon");
    const text = () => get('.prince-planet-modal .ps-description > [aria-hidden="false"]').textContent;
    const reading = text();
    expect(get(".prince-planet-modal").textContent).not.toContain("Third House");
    expect(document.querySelector("button.ps-epithet")).toBeNull();
    click('[aria-label="Explain Capricorn"]');
    expect(text()).toContain("Cardinal Earth sign ruled by Saturn");
    expect(document.querySelector('[aria-label="Explain Capricorn"]')).toBeNull();
    click('[aria-label="Explain Detriment"]');
    const detriment = text();
    expect(detriment).toContain("The Moon is in detriment in Capricorn");
    expect(detriment).toContain("In your third house");
    expect(detriment).toContain("both options you draw restore Health or neither does");
    click('[aria-label="Study Moon"]');
    click('[aria-label="Explain Base"]');
    expect(text()).toContain("Base stats");
    expect(document.querySelector('[aria-label="Explain Base"]')).toBeNull();
    click('[aria-label="Explain Detriment"]');
    expect(text()).toBe(detriment);
    click(".prince-planet-modal button.ps-epithet");
    expect(text()).toBe(reading);
  });

  it("separates a stat’s purpose from the planet’s nature and the sign’s contribution", () => {
    savePrince(createStubPrince({ seed: 14 })); // Venus in Leo.
    mount();
    inspect();
    clickArtwork("Venus");
    const text = () => get('.prince-planet-modal .ps-description > [aria-hidden="false"]').textContent;
    const reading = text();
    click('[aria-label="Explain Leo"]');
    expect(text()).toContain("Fixed Fire sign");
    click('[aria-label="Study Venus"]');
    click('[aria-label="Explain Stamina"]');
    expect(text()).toBe("Stamina sets a planet’s maximum Health.");
    click('[aria-label="Explain Base Stamina 48"]');
    expect(text()).toBe("Venus's Stamina is strong by nature.");
    click('[aria-label="Explain Place Stamina 12"]');
    expect(text()).toBe("Leo, a Fixed sign, lifts it.");
    expect(document.querySelector('[aria-label="Explain Place Stamina 12"]')).toBeNull();
    const total = get('[aria-label="Explain Stamina"]').closest("tr")!.lastElementChild!;
    expect(total.textContent).toBe("60");
    expect(total.querySelector("button")).toBeNull();
    click(".prince-planet-modal button.ps-epithet");
    expect(text()).toBe(reading);
  });

  it.each([
    [65, "In Sect", "morning star", "adds 12 Fortune"],
    [85, "Out of Sect", "evening star", "no sect bonus"],
  ] as const)("distinguishes Mercury’s sect at %i° from Gemini’s Fortune bonus", (longitude, label, phase, effect) => {
    const prince = createStubPrince();
    const placements = derivePlacements({
      longitudes: { Sun: 75, Mercury: longitude, Moon: 275, Venus: 88, Mars: 122, Jupiter: 11, Saturn: 330 },
      ascendantLongitude: 210,
      isDiurnal: true,
    });
    prince.chart = { ...prince.chart, ...placements, isDiurnal: true };
    savePrince(prince);
    mount();
    inspect();
    clickArtwork("Mercury");
    click(`[aria-label="Explain ${label}"]`);
    const text = () => get('.prince-planet-modal .ps-description > [aria-hidden="false"]').textContent;
    expect(text()).toContain(phase);
    expect(text()).toContain(effect);
    click('[aria-label="Study Mercury"]');
    click('[aria-label^="Explain Place Fortune "]');
    expect(text()).toContain("Gemini, an Air sign, lifts it.");
    expect(text()?.includes("in sect")).toBe(label === "In Sect");
  });

  it("reads a sign and its natal house, including signs with no planets", () => {
    const prince = createStubPrince({ seed: 728231996 }); // Scorpio rising.
    savePrince(prince);
    mount();
    inspect();
    const capricorn = get('.prince-artwork [aria-label="Capricorn"]');
    act(() => {
      capricorn.focus();
      capricorn.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    const text = () => get('.prince-sign-modal .ps-description > [aria-hidden="false"]').textContent;
    const reading = text();
    expect(get(".prince-sign-modal").querySelector(".narrative-house-gloss")).toBeNull();
    expect(reading).toContain("Cardinal Earth sign ruled by Saturn");
    expect(reading).toContain("Moon and Venus");
    expect(document.querySelector(".prince-sign-modal .ps-title button")).toBeNull();
    click('[aria-label="Explain Third House"]');
    expect(document.querySelector(".prince-sign-modal .eyebrow button")).toBeNull();
    click(".prince-sign-modal .eyebrow");
    expect(text()).toMatch(/^The third house concerns siblings and short trips\./);
    expect(text()).not.toContain("Saturn");
    expect(text()).toContain("The Moon has its Joy here. At full Health, it can offer an additional response.");
    click(".prince-sign-modal .ps-title button");
    expect(text()).toBe(reading);
    expect(get('[aria-label="Explain Third House"]').textContent).toBe("Third House");
    act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    expect(document.activeElement).toBe(capricorn);
    clickArtwork("Aries");
    expect(text()).toContain("ruled by Mars");
    click('[aria-label="Explain Sixth House"]');
    expect(text()).toContain("The sixth house concerns illness and service.");
    expect(text()).toContain("Mars has its Joy here.");
    expect(loadPrince()).toEqual(prince);
  });

  it("follows planets across readings in one dialog and closes directly to the chart", () => {
    const prince = createStubPrince({ seed: 728231996, numRelationalEncounters: 8 });
    savePrince(prince);
    mount();
    inspect();
    const trigger = get('.prince-artwork [aria-label="Capricorn"]');
    clickArtwork("Capricorn");
    const dialog = get(".prince-sign-modal");
    const names = () => [...dialog.querySelectorAll<HTMLButtonElement>(".prince-planet-link")];
    expect(names().map(b => b.textContent)).toEqual(["Saturn", "Moon", "Venus"]);
    click('[aria-label="Explain Third House"]');
    expect(names().map(b => b.textContent)).toEqual(["Moon"]);
    click(".prince-planet-link");
    expect(get('.prince-planet-modal[aria-label="Moon"]')).toBe(dialog);
    click('[aria-label="Study Moon"]');
    click('[aria-label="Explain Detriment"]');
    expect(names()).toHaveLength(0);
    click('[aria-label="Explain Capricorn"]');
    expect(names().map(b => b.textContent)).toEqual(["Saturn"]);
    click(".prince-planet-link");
    expect(get('.prince-planet-modal[aria-label="Saturn"]')).toBe(dialog);
    expect(dialog.textContent).toContain("Revealed after 32 relational encounters.");
    expect(dialog.querySelector("table")).toBeNull();
    click(".prince-planet-modal .info-card-close");
    expect(document.activeElement).toBe(trigger);
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1);
    expect(loadPrince()).toEqual(prince);
  });

  it("explains an unrevealed planet’s placement without exposing its reading or stats", () => {
    const prince = createStubPrince({ numRelationalEncounters: 0 });
    savePrince(prince);
    mount();
    inspect();
    const mercury = get('.prince-modal [aria-label="Mercury"]');
    expect(mercury.querySelector("circle[stroke-dasharray]")).not.toBeNull();
    act(() => {
      mercury.focus();
      mercury.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    });
    const preview = get('.prince-planet-modal[aria-label="Mercury"]');
    const { sign } = prince.chart.planets.Mercury;
    expect(preview.textContent).toContain(sign);
    expect(preview.textContent).toContain("Revealed after 1 relational encounter.");
    click(`[aria-label="Explain ${sign}"]`);
    expect(get('.ps-description > [aria-hidden="false"]').textContent).toContain("ruled by");
    expect(preview.textContent).not.toContain(PLANET_INTRODUCTIONS.Mercury[sign]);
    expect(preview.querySelector('table, [aria-label="Study Mercury"], [aria-label$="Sect"]')).toBeNull();
    expect(get(".prince-planet-modal .ps-epithet").textContent).toBe("UNREVEALED");
    click(".prince-planet-modal button.ps-epithet");
    expect(get('.ps-description > [aria-hidden="false"]').textContent).toContain("Revealed after 1 relational encounter.");
  });

  it("engraves every achievement with a distinct glyph before it is earned", () => {
    savePrince(createStubPrince({ numRelationalEncounters: 0 }));
    mount();
    inspect();
    const glyphs = Array.from(document.querySelectorAll('[aria-label="Achievements"] .mark-tile + g'));
    expect(new Set(glyphs.map(glyph => glyph.innerHTML)).size).toBe(ACHIEVEMENTS.length);
    for (const glyph of glyphs) {
      expect(glyph.getAttribute("color")).toBe(NEUTRAL.mist);
      expect(Number(glyph.getAttribute("opacity"))).toBe(ACHIEVEMENT_STYLE.engravedOpacity);
    }
  });

  it("shows the achievement condition and earned status without listing progress from the current run", () => {
    const prince = createStubPrince({ achievements: achievementBit(MARK.treeOfLife) | achievementBit(MARK.philosophersStone) });
    const run = beginRun(42);
    run.achievementProgress = {
      houses: [2, 6], joys: [], rulers: [], grown: { Mercury: ["affliction", "resolve"] },
      conquered: 0, spentLight: false, choseDamage: false, lastEmber: "waiting", voices: [], actors: [],
    };
    prince.runs = [run];
    savePrince(prince);
    mount();
    inspect();
    expect(get('[aria-label="The Tree of Life"] .mark-tile + g').getAttribute("color")).toBe(NEUTRAL.bone);
    clickArtwork("The Tree of Life");
    expect(get(".achievement-modal .earned").textContent).toContain("The Tree of Life");
    expect(get(".achievement-modal .earned").textContent).toContain("Kabbalistic tree");
    click(".achievement-modal .info-card-close");
    clickArtwork("The Philosopher’s Stone");
    const stone = get(".achievement-modal .earned");
    expect(stone.textContent).toContain("Grow all four stats of a single planet in one run.");
    expect(stone.textContent).not.toContain("Mercury");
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
    expect(menuButton("Inspect Chart").disabled).toBe(true);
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
