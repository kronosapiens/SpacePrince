import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { RunStars } from "@/components/RunStars";
import { beginRun, MAPS_PER_RUN } from "@/game/run";
import { getEffectiveStatsFromPlacement } from "@/game/relational";
import type { Prince } from "@/game/types";
import { createStubPrince } from "./fixtures";
import { SPANDREL, STAR_RECTANGLES } from "@/svg/prince-style";

vi.mock("@/audio/engine", () => ({ playUISound: vi.fn() }));

function stars(prince: Prince, arrivingRunId?: string) {
  const doc = new DOMParser().parseFromString(
    renderToStaticMarkup(<svg><RunStars prince={prince} arrivingRunId={arrivingRunId} /></svg>), "image/svg+xml",
  );
  return [...doc.querySelectorAll('[aria-label="Past journeys"] > g')];
}

describe("run stars", () => {
  it("uses mirrored, adjacent rectangles of equal area whose lower inner corners touch the arc", () => {
    const rectangles = [...STAR_RECTANGLES].sort((a, b) => a.x - b.x);
    const area = rectangles[0]!.width * rectangles[0]!.height;
    let edge = SPANDREL.left;
    for (const [index, rectangle] of rectangles.entries()) {
      const { x, y, width, height } = rectangle;
      expect(width * height).toBeCloseTo(area, 8);
      expect(x).toBeCloseTo(edge, 8);
      expect(y).toBe(SPANDREL.top);
      expect(y + height).toBeLessThanOrEqual(SPANDREL.bottom);
      const innerX = x < SPANDREL.centerX ? x + width : x;
      expect(Math.hypot(innerX - SPANDREL.centerX, y + height - SPANDREL.centerY))
        .toBeCloseTo(SPANDREL.radius, 8);
      const mirror = rectangles[rectangles.length - 1 - index]!;
      expect(mirror.x).toBeCloseTo(2 * SPANDREL.centerX - x - width, 8);
      expect(mirror.width).toBe(width);
      expect(mirror.height).toBe(height);
      edge = x + width;
    }
    expect(edge).toBeCloseTo(SPANDREL.right, 8);
  });

  it("places star centres across both corners within the rectangles", () => {
    const prince = createStubPrince();
    prince.runs = Array.from({ length: 80 }, (_, seed) => ({
      ...beginRun(seed), mapsCompleted: MAPS_PER_RUN,
    }));
    const rendered = stars(prince);
    expect(rendered).toHaveLength(80);
    const positions = rendered.map((star) => {
      const circle = star.querySelector("circle")!;
      return { x: Number(circle.getAttribute("cx")), y: Number(circle.getAttribute("cy")) };
    });
    for (const { x, y } of positions) {
      expect(STAR_RECTANGLES.some((rectangle) =>
        x >= rectangle.x && x < rectangle.x + rectangle.width &&
        y >= rectangle.y && y < rectangle.y + rectangle.height,
      )).toBe(true);
    }
    // The old rectangular field stopped at y=100.
    expect(positions.some(({ x, y }) => x < 200 && y > 150)).toBe(true);
    expect(positions.some(({ x, y }) => x > 600 && y > 150)).toBe(true);
  });

  it("shows every finished run, with brighter, larger stars for more Light", () => {
    const prince = createStubPrince();
    const earlyRun = beginRun(1);
    earlyRun.state.Moon.tension = getEffectiveStatsFromPlacement(prince.chart.planets.Moon).resolve;
    const completed = [64, 512, 4096].map((light, index) => ({
      ...beginRun(index + 2), light, mapsCompleted: MAPS_PER_RUN,
    }));
    prince.runs = [earlyRun, ...completed, beginRun(5)];

    const rendered = stars(prince);
    expect(rendered).toHaveLength(4);
    const brightness = rendered.map((star) => Number(star.firstElementChild!.getAttribute("opacity")));
    const cores = rendered.map((star) => Number(star.querySelector("circle:last-child")!.getAttribute("r")));
    const halos = rendered.map((star) => Number(star.querySelector("circle")!.getAttribute("r")));
    for (const values of [brightness, cores, halos]) {
      expect(values[0]).toBeGreaterThan(0);
      for (let i = 1; i < values.length; i++) expect(values[i]).toBeGreaterThan(values[i - 1]!);
    }
    // 64 times the Light adds eight times the radius above the zero-Light baseline.
    expect(halos[3]! - halos[0]!).toBeCloseTo(8 * (halos[1]! - halos[0]!));
    expect(rendered[0]!.getAttribute("aria-label")).toContain("0 Light");
    expect(rendered[0]!.querySelector("title")).toBeNull();

    prince.runs.at(-1)!.mapsCompleted = MAPS_PER_RUN;
    expect(stars(prince)).toHaveLength(5);
  });

  it("keeps stars stable through reloads and new runs while equal scores occupy different positions", () => {
    const prince = createStubPrince();
    prince.runs = [1, 2].map((seed) => ({
      ...beginRun(seed), light: 512, mapsCompleted: MAPS_PER_RUN,
    }));
    const original = stars(prince).map((star) => star.outerHTML);
    expect(stars(JSON.parse(JSON.stringify(prince)) as Prince).map((star) => star.outerHTML)).toEqual(original);
    const positions = stars(prince).map((star) => {
      const circle = star.querySelector("circle")!;
      return [circle.getAttribute("cx"), circle.getAttribute("cy")];
    });
    expect(positions[0]).not.toEqual(positions[1]);

    prince.runs.push({ ...beginRun(3), light: 100000, mapsCompleted: MAPS_PER_RUN });
    expect(stars(prince).slice(0, 2).map((star) => star.outerHTML)).toEqual(original);
  });

  it("opens the highlighted star even when a click rounds across the boundary of overlapping targets", () => {
    const prince = createStubPrince({ seed: 211 });
    prince.runs = [1, 2].map((seed) => ({ ...beginRun(seed), mapsCompleted: MAPS_PER_RUN }));
    const inspect = vi.fn();
    const host = document.body.appendChild(document.createElement("div"));
    const root = createRoot(host);
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
    try {
      act(() => root.render(<svg><RunStars prince={prince} onInspect={inspect} /></svg>));
      const field = host.querySelector<SVGGElement>('[aria-label="Past journeys"]')!;
      field.getScreenCTM = () => ({ inverse: () => ({}) } as DOMMatrix);
      vi.stubGlobal("DOMPoint", class {
        constructor(readonly x: number, readonly y: number) {}
        matrixTransform() { return this; }
      });
      const [first, second] = field.querySelectorAll('[role="button"]');
      // This Prince's first two stars are centred at (266, 47) and (263, 43).
      const event = { bubbles: true, clientX: 264.5, clientY: 45.5, detail: 1 };
      act(() => second!.dispatchEvent(new MouseEvent("pointermove", event)));
      expect(field.querySelector("[data-hovered]")).toBe(first);
      const press = new MouseEvent("pointerdown", { ...event, cancelable: true });
      act(() => second!.dispatchEvent(press));
      expect(press.defaultPrevented).toBe(true); // The overlapping circle would take focus.
      act(() => second!.dispatchEvent(new MouseEvent("click", { ...event, clientX: 264, clientY: 45 })));
      expect(inspect).toHaveBeenCalledExactlyOnceWith(0);
      expect(document.activeElement).toBe(first);
    } finally {
      act(() => root.unmount());
      host.remove();
      vi.unstubAllGlobals();
    }
  });

  it("keeps the arriving star's bloom and ring separate from the permanent artwork", () => {
    const prince = createStubPrince();
    prince.runs = [1, 2, 3].map((seed) => ({
      ...beginRun(seed), light: 512, mapsCompleted: MAPS_PER_RUN,
    }));
    const plain = stars(prince);
    const [first, arriving, last] = stars(prince, prince.runs[1]!.id);
    expect([first!.outerHTML, last!.outerHTML]).toEqual([plain[0]!.outerHTML, plain[2]!.outerHTML]);
    expect(arriving!.getAttribute("class")).toBe("run-star-arrive");
    expect(arriving!.firstElementChild!.outerHTML).toBe(plain[1]!.firstElementChild!.outerHTML);
    expect(arriving!.querySelector("[data-arrival] .run-star-bloom")).not.toBeNull();
    expect(arriving!.querySelector("[data-arrival] .run-star-ring")).not.toBeNull();
    expect(plain.map((star) => star.outerHTML).join("")).not.toContain("run-star");
  });
});
