import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GuideOverlay, type GuideNote } from "@/components/GuideOverlay";
import { chartShape, PLANET_REACH } from "@/components/chart-guide";

let root: Root;
let container: HTMLDivElement;
beforeEach(() => {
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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function mount() {
  const onGameClick = vi.fn();
  const onClose = vi.fn();
  function Tutorial() {
    const [open, setOpen] = useState(false);
    const [page, setPage] = useState("first");
    return (
      <div>
        <button type="button" data-guide="target" onClick={() => { onGameClick(); setPage("second"); }}>Game content</button>
        <GuideOverlay
          open={open}
          page={page}
          label={page === "first" ? "First" : "Second"}
          notes={page === "idle" ? [] : [{ key: "note", anchor: "target", placement: "bottom", label: "Note", body: "Explanation" }]}
          openLabel="Open guide"
          closeLabel="Close guide"
          onOpen={() => setOpen(true)}
          onClose={() => { onClose(); setOpen(false); }}
        />
        <button type="button" className="idle" onClick={() => setPage("idle")}>Play</button>
      </div>
    );
  }
  act(() => root.render(<Tutorial />));
  click(".screen-help-button");
  return { onGameClick, onClose };
}

function click(selector: string) {
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  act(() => element.click());
}
const page = () => document.querySelector(".guide-overlay")?.getAttribute("aria-label");

describe("guide placement", () => {
  it("scrolls mobile guide targets above the notes on each page", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const scroll = vi.fn();
    vi.stubGlobal("scrollBy", scroll);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.dataset.guide === "target") return new DOMRect(16, 900, 100, 44);
      if (this.classList.contains("guide-mobile-card")) return new DOMRect(12, 400, 296, 120);
      return new DOMRect();
    });
    mount();
    act(() => vi.runOnlyPendingTimers());
    expect(scroll).toHaveBeenCalledWith({ top: 694, behavior: "instant" });
    scroll.mockClear();
    click('[data-guide="target"]');
    act(() => vi.runOnlyPendingTimers());
    expect(scroll).toHaveBeenCalledTimes(1);
    expect(page()).toBe("Second");
  });

  it("keeps planets clear only while their chart is highlighted", () => {
    vi.stubGlobal("innerWidth", 1600);
    vi.stubGlobal("innerHeight", 1200);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(320);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(132);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.dataset.guide === "target") return new DOMRect(700, 300, 200, 44);
      if (this.dataset.guide === "wheel-self") return new DOMRect(500, 100, 1000, 1000);
      if (this.dataset.guide === "planet-self-mars") return new DOMRect(780, 420, 40, 40);
      return new DOMRect();
    });
    function Tutorial() {
      const [step, setStep] = useState("chart");
      return <>
        <div data-guide="target" />
        <div data-guide="wheel-self"><div data-guide="planet-self-mars" /></div>
        <button type="button" className="next" onClick={() => setStep("read")} />
        <GuideOverlay
          open page={step} label={step}
          notes={[{
            key: "note", anchor: "target", placement: "bottom", label: "Note", body: "Explanation",
            spotlights: step === "chart" ? ["target", "wheel-self"] : ["target"],
          }]}
          shapes={{
            measure: ["wheel-self", "planet-self-mars"],
            shape: (id, rects) => chartShape(id, rects, () => PLANET_REACH),
          }}
          openLabel="Open guide" closeLabel="Close guide"
          onOpen={() => {}} onClose={() => {}}
        />
      </>;
    }
    act(() => root.render(<Tutorial />));
    const noteTop = () => Number.parseFloat(document.querySelector<HTMLElement>(".guide-note")!.style.top);
    expect(noteTop() + 132).toBeLessThan(300);
    click(".next");
    expect(noteTop()).toBeGreaterThan(344);
    expect(noteTop()).toBeLessThan(440);
  });

  it.each([0, 45, 90, -45])("connects to the aspect midpoint at %s degrees and places the note beside its rotated bounds", (angle) => {
    vi.stubGlobal("innerWidth", 1600);
    vi.stubGlobal("innerHeight", 1000);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(320);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(132);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return this.dataset.guide === "aspect" ? new DOMRect(300, 150, 600, 600) : new DOMRect();
    });
    act(() => root.render(<>
      <div data-guide="aspect" />
      <GuideOverlay
        open page="chart" label="Chart"
        notes={[{ key: "aspect", anchor: "aspect", placement: "right", label: "Aspects", body: "Explanation" }]}
        shapes={{ shape: () => ({ rect: { x: 300, y: 443, width: 600, height: 14, angle }, radius: 7 }) }}
        openLabel="Open guide" closeLabel="Close guide"
        onOpen={() => {}} onClose={() => {}}
      />
    </>));

    const points = document.querySelector(".guide-leader")!.getAttribute("points")!.split(" ").map(p => p.split(",").map(Number));
    expect(points).toHaveLength(2);
    expect(points[0]).toEqual([600, 450]);
    const note = document.querySelector<HTMLElement>(".guide-note")!;
    const left = Number.parseFloat(note.style.left);
    const top = Number.parseFloat(note.style.top);
    const [endX, endY] = points[1]!;
    expect(endX).toBeGreaterThanOrEqual(left);
    expect(endX).toBeLessThanOrEqual(left + 320);
    expect(endY).toBeGreaterThanOrEqual(top);
    expect(endY).toBeLessThanOrEqual(top + 132);
    expect(endX === left || endX === left + 320 || endY === top || endY === top + 132).toBe(true);
    if (angle === 0) expect(points[1]).toEqual([600, 415]);
    if (angle === 90) expect(left).toBeCloseTo(635);
  });

  it("takes a nearby slide before a larger move around the same obstacle", () => {
    vi.stubGlobal("innerWidth", 1600);
    vi.stubGlobal("innerHeight", 1000);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(320);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(132);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return this.dataset.guide === "target" ? new DOMRect(700, 90, 200, 44) : new DOMRect();
    });
    act(() => root.render(<>
      <div data-guide="target" />
      <div data-guide="chart" />
      <GuideOverlay
        open page="chart" label="Chart"
        notes={[{ key: "note", anchor: "target", spotlights: ["target", "chart"], placement: "bottom", label: "Note", body: "Explanation" }]}
        shapes={{ shape: (id) => id === "chart" ? {
          rect: { x: 0, y: 0, width: 1600, height: 1000 }, radius: 0, lift: true,
          obstacles: [
            { x: 940, y: 250, width: 120, height: 120 },
            { x: 200, y: 18, width: 500, height: 130 },
            { x: 910, y: 18, width: 500, height: 130 },
          ],
        } : undefined }}
        openLabel="Open guide" closeLabel="Close guide"
        onOpen={() => {}} onClose={() => {}}
      />
    </>));
    const note = document.querySelector<HTMLElement>(".guide-note")!;
    expect(Number.parseFloat(note.style.left)).toBe(612);
    expect(Number.parseFloat(note.style.top)).toBe(167.5);
  });

  it("keeps an inward note inside the box its target belongs to", () => {
    vi.stubGlobal("innerWidth", 1600);
    vi.stubGlobal("innerHeight", 1000);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(320);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(110);
    // A target in the box's corner: a note centred on any side of it sticks out.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return this.dataset.guide === "target" ? new DOMRect(820, 220, 40, 40) : new DOMRect();
    });
    const box = { x: 800, y: 200, width: 600, height: 600 };
    act(() => root.render(<>
      <div data-guide="target" />
      <GuideOverlay
        open page="chart" label="Chart"
        notes={[{ key: "note", anchor: "target", placement: "inward", label: "Note", body: "Explanation" }]}
        shapes={{ inwardWithin: () => box }}
        openLabel="Open guide" closeLabel="Close guide"
        onOpen={() => {}} onClose={() => {}}
      />
    </>));
    const note = document.querySelector<HTMLElement>(".guide-note")!;
    const left = Number.parseFloat(note.style.left);
    const top = Number.parseFloat(note.style.top);
    expect(left).toBeGreaterThanOrEqual(box.x);
    expect(left + 320).toBeLessThanOrEqual(box.x + box.width);
    expect(top).toBeGreaterThanOrEqual(box.y);
    expect(top + 110).toBeLessThanOrEqual(box.y + box.height);
  });

  it("keeps a note off an area the screen asks it to avoid", () => {
    vi.stubGlobal("innerWidth", 1600);
    vi.stubGlobal("innerHeight", 1000);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(320);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(110);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return this.dataset.guide === "target" ? new DOMRect(700, 300, 200, 44) : new DOMRect();
    });
    // Under the target, where a note that prefers the bottom would sit.
    const area = { x: 600, y: 360, width: 400, height: 200 };
    const tutorial = (avoid: boolean) => (<>
      <div data-guide="target" />
      <GuideOverlay
        open page="scene" label="Scene"
        notes={[{ key: "note", anchor: "target", placement: "bottom", label: "Note", body: "Explanation" }]}
        shapes={avoid ? { avoid: () => [area] } : undefined}
        openLabel="Open guide" closeLabel="Close guide"
        onOpen={() => {}} onClose={() => {}}
      />
    </>);
    const covers = () => {
      const note = document.querySelector<HTMLElement>(".guide-note")!;
      const left = Number.parseFloat(note.style.left);
      const top = Number.parseFloat(note.style.top);
      return left < area.x + area.width && left + 320 > area.x && top < area.y + area.height && top + 110 > area.y;
    };
    act(() => root.render(tutorial(false)));
    expect(covers()).toBe(true);
    act(() => root.render(tutorial(true)));
    expect(covers()).toBe(false);
  });

  it("keeps an overview centred beneath its anchor, with or without notes", () => {
    vi.stubGlobal("innerWidth", 1600);
    vi.stubGlobal("innerHeight", 1000);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(240);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(88);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.dataset.guide === "sentence") return new DOMRect(600, 100, 400, 34);
      return this.dataset.guide === "target" ? new DOMRect(780, 300, 40, 40) : new DOMRect();
    });
    const tutorial = (notes: GuideNote[]) => (<>
      <div data-guide="sentence" />
      <div data-guide="target" />
      <GuideOverlay
        open page="chart" label="Chart" notes={notes}
        overview={{ anchor: "sentence", label: "The screen", body: "About the screen" }}
        openLabel="Open guide" closeLabel="Close guide"
        onOpen={() => {}} onClose={() => {}}
      />
    </>);
    act(() => root.render(tutorial([])));
    const overview = () => document.querySelector<HTMLElement>(".guide-overview")!;
    expect(overview().querySelector(".guide-note-label")!.textContent).toBe("The screen");
    expect(overview().querySelector(".guide-note-body")!.textContent).toBe("About the screen");
    expect([overview().style.left, overview().style.top]).toEqual(["680px", "144px"]);

    // A note that would sit above its target, where the overview is, goes elsewhere.
    act(() => root.render(tutorial([{ key: "note", anchor: "target", placement: "top", label: "Note", body: "Explanation" }])));
    expect([overview().style.left, overview().style.top]).toEqual(["680px", "144px"]);
    const note = document.querySelector<HTMLElement>(".guide-note:not(.guide-overview)")!;
    const top = Number.parseFloat(note.style.top);
    const left = Number.parseFloat(note.style.left);
    expect(top >= 232 + 8 || top + 88 <= 144 - 8 || left >= 920 + 8 || left + 240 <= 680 - 8).toBe(true);
  });

  it("puts an overview where its own placement says, from the measured elements", () => {
    vi.stubGlobal("innerWidth", 1600);
    vi.stubGlobal("innerHeight", 1000);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(240);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(88);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return this.dataset.guide === "coin" ? new DOMRect(800, 100, 76, 76) : new DOMRect();
    });
    act(() => root.render(<>
      <div data-guide="coin" />
      <GuideOverlay
        open page="scene" label="Scene" notes={[]}
        shapes={{ measure: ["coin"] }}
        overview={{
          label: "The screen", body: "About the screen",
          // Its right edge 30px left of the coin, its top level with the coin's.
          place: (rects, size) => rects.coin && { x: rects.coin.x - 30 - size.width, y: rects.coin.y },
        }}
        openLabel="Open guide" closeLabel="Close guide"
        onOpen={() => {}} onClose={() => {}}
      />
    </>));
    const overview = document.querySelector<HTMLElement>(".guide-overview")!;
    expect([overview.style.left, overview.style.top]).toEqual(["530px", "100px"]);
  });

  it("leaves the screen undimmed on a page that asks for it, keeping the rings", () => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      return this.dataset.guide === "target" ? new DOMRect(300, 300, 200, 44) : new DOMRect();
    });
    const tutorial = (dimmed: boolean) => (<>
      <div data-guide="target" />
      <GuideOverlay
        open page="scene" label="Scene" dimmed={dimmed}
        notes={[{ key: "note", anchor: "target", placement: "bottom", label: "Note", body: "Explanation" }]}
        openLabel="Open guide" closeLabel="Close guide"
        onOpen={() => {}} onClose={() => {}}
      />
    </>);
    act(() => root.render(tutorial(true)));
    expect(document.querySelector(".guide-veil > rect[mask]")).not.toBeNull();
    act(() => root.render(tutorial(false)));
    expect(document.querySelector(".guide-veil > rect[mask]")).toBeNull();
    expect(document.querySelector(".guide-ring")).not.toBeNull();
  });

  it("stops avoiding an area when the next screen no longer highlights it", () => {
    vi.stubGlobal("innerWidth", 1600);
    vi.stubGlobal("innerHeight", 1000);
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(320);
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(132);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
      if (this.dataset.guide === "target") return new DOMRect(700, 300, 200, 44);
      if (this.dataset.guide === "background") return new DOMRect(650, 360, 300, 160);
      return new DOMRect();
    });
    function Tutorial() {
      const [step, setStep] = useState("first");
      return <>
        <div data-guide="target">Target</div>
        <div data-guide="background">Background</div>
        <button type="button" className="next" onClick={() => setStep("second")} />
        <GuideOverlay
          open page={step} label={step}
          notes={[{
            key: "note", anchor: "target", placement: "bottom", label: "Note", body: "Explanation",
            spotlights: step === "first" ? ["target", "background"] : ["target"],
          }]}
          shapes={{ measure: ["background"] }}
          openLabel="Open guide" closeLabel="Close guide"
          onOpen={() => {}} onClose={() => {}}
        />
      </>;
    }
    act(() => root.render(<Tutorial />));
    const note = () => document.querySelector<HTMLElement>(".guide-note")!;
    expect(Number.parseFloat(note().style.top) + 132).toBeLessThan(300);
    expect(document.querySelectorAll(".guide-ring")).toHaveLength(2);

    click(".next");
    expect(Number.parseFloat(note().style.top)).toBeGreaterThan(360);
    expect(Number.parseFloat(note().style.left) + 160).toBeCloseTo(800.5);
    expect(document.querySelectorAll(".guide-ring")).toHaveLength(1);
  });
});

describe("guide over a live screen", () => {
  it("follows the screen's page while the game beneath takes the clicks", () => {
    const { onGameClick, onClose } = mount();
    expect(page()).toBe("First");
    expect(document.querySelector(".guide-step")).toBeNull();
    click(".guide-note");
    click(".guide-bar");
    expect(page()).toBe("First");
    click('[data-guide="target"]');
    expect(onGameClick).toHaveBeenCalledTimes(1);
    expect(page()).toBe("Second");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("clears to its close control alone while the screen waits on nothing", () => {
    mount();
    expect(document.querySelector(".guide-veil")).not.toBeNull();
    click(".idle");
    expect(document.querySelector(".guide-veil")).toBeNull();
    expect(document.querySelector(".guide-note")).toBeNull();
    expect(document.querySelector(".guide-mobile-card")).toBeNull();
    expect(document.querySelector(".guide-close")).not.toBeNull();
  });

  it("closes with the close button or Escape", () => {
    const { onClose } = mount();
    click(".guide-close");
    expect(page()).toBeUndefined();
    click(".screen-help-button");
    expect(page()).toBe("First");
    act(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(page()).toBeUndefined();
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
