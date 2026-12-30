import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from "react";
import { useMobileLayout } from "@/components/useMobileLayout";
import { createPortal } from "react-dom";
import { playUISound } from "@/audio/engine";
import { playFocusSound, playHoverSound } from "@/audio/interaction";

export type GuidePlacement = "top" | "right" | "bottom" | "left";

export interface GuidePoint {
  x: number;
  y: number;
}

export interface GuideRect {
  x: number;
  y: number;
  width: number;
  height: number;
  /** For a line element: its endpoints on screen. */
  line?: [GuidePoint, GuidePoint];
  /** For a capsule drawn along a line: its rotation about its centre. */
  angle?: number;
}

export type GuideRects = Record<string, GuideRect>;

export interface GuideNote {
  key: string;
  /** The `data-guide` element the note points at. */
  anchor: string;
  /** What the veil lifts for this note; the anchor alone when unset. */
  spotlights?: string[];
  /** The side the note prefers. `outward` leans away from the point
   *  `shapes.outwardFrom` names, so the note leaves the shape it belongs to
   *  rather than crossing it. `inward` does the reverse: it leans toward the
   *  centre of the box `shapes.inwardWithin` names and stays inside it. */
  placement: GuidePlacement | "outward" | "inward";
  label: string;
  body: ReactNode;
}

/** A lit shape: its box, its corner radius (half the larger side for a circle),
 *  and whether the veil lifts it without a ring. */
export interface GuideShape {
  rect: GuideRect;
  radius: number;
  lift?: boolean;
  /** Parts of a lifted shape that notes keep clear of while it is highlighted. */
  obstacles?: GuideRect[];
}

export interface GuideShapes {
  /** Ids to measure beyond what the notes name, for shape geometry. */
  measure?: string[];
  /** The lit shape for an id when it isn't the default padded box; `undefined`
   *  falls through to the default. */
  shape?: (id: string, rects: GuideRects) => GuideShape | undefined;
  /** For `outward` notes: the point the note should move away from; `undefined`
   *  falls back to the `top` order. */
  outwardFrom?: (anchor: string, rects: GuideRects) => GuidePoint | undefined;
  /** For `inward` notes: the box the note stays inside; `undefined` falls back
   *  to the `top` order. */
  inwardWithin?: (anchor: string, rects: GuideRects) => GuideRect | undefined;
  /** Areas the notes keep clear of without lighting them: where a card the
   *  screen may open would sit. */
  avoid?: (rects: GuideRects) => GuideRect[];
}

export interface GuideSize {
  width: number;
  height: number;
}

/** A box with no leader. It can highlight controls without a separate note.
 *  It sits centred beneath the `data-guide` element `anchor` names, or
 *  where `place` puts its top-left corner, worked out from the measured
 *  elements (those `shapes.measure` lists) and the box's own size. */
export type GuideOverview = { label: string; body: ReactNode; spotlights?: string[] } & (
  | { anchor: string }
  | { place: (rects: GuideRects, size: GuideSize) => GuidePoint | undefined }
);

export interface GuideOverlayProps {
  open: boolean;
  /** The page on show; its notes are measured afresh when it changes. */
  page: string;
  /** The page's name: the overlay's accessible name and the phone card's heading. */
  label: string;
  /** The page's notes, if any. */
  notes: GuideNote[];
  /** Stays while the pages turn and while a page has no notes; the notes keep
   *  clear of it. */
  overview?: GuideOverview;
  /** Dim everything the notes do not light. False on a page where the whole
   *  screen matters: nothing is dimmed, and the notes' targets keep their
   *  rings. Defaults to true. */
  dimmed?: boolean;
  shapes?: GuideShapes;
  /** aria-label for the `?` trigger. */
  openLabel: string;
  /** aria-label for the close button. */
  closeLabel: string;
  onOpen: () => void;
  onClose: () => void;
}

const NOTE_WIDTH = 320;
const NOTE_HEIGHT = 96; // until measured
const NOTE_GAP = 28;
const OVERVIEW_WIDTH = 240; // until measured; `.guide-overview`'s max-width
export const OVERVIEW_GAP = 10;
const EDGE = 18;
/** Notes stay well off the bottom, where a screen keeps its own labels. */
const EDGE_BOTTOM = 60;
const AVOID_PAD = 8;
/** One dash and one gap of the ring's stroke, in px (`.guide-ring`).
 *  Each ring's pathLength is a whole number of periods, so the pattern closes
 *  on itself without a seam whatever the ring's size. */
const DASH_PERIOD = 8;
/** Corners: one small radius for every box, matching the notes. */
export const BOX_RADIUS = 8;

const ORDER: Record<GuidePlacement, GuidePlacement[]> = {
  top: ["top", "bottom", "left", "right"],
  bottom: ["bottom", "top", "left", "right"],
  left: ["left", "right", "top", "bottom"],
  right: ["right", "left", "top", "bottom"],
};
const SIDE_VECTOR: Record<GuidePlacement, [number, number]> = {
  top: [0, -1],
  bottom: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

/** Sides ranked by how far they point from `from` through `to`, so a note
 *  leaves by the nearest edge and only crosses back as a last resort. */
function outwardOrder(from: GuidePoint, to: GuidePoint): GuidePlacement[] {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  return (Object.keys(SIDE_VECTOR) as GuidePlacement[]).sort((a, b) => {
    const [ax, ay] = SIDE_VECTOR[a];
    const [bx, by] = SIDE_VECTOR[b];
    return (bx * dx + by * dy) / len - (ax * dx + ay * dy) / len;
  });
}

/** An element's box, widened to any `data-guide-part` descendants — a readout's
 *  projected gain hangs outside its parent's box. */
function measureRect(element: Element): GuideRect {
  const box = element.getBoundingClientRect();
  if (element instanceof SVGLineElement) {
    const ctm = element.getScreenCTM();
    if (ctm) {
      const at = (x: number, y: number) => {
        const p = new DOMPoint(x, y).matrixTransform(ctm);
        return { x: p.x, y: p.y };
      };
      const line: [GuidePoint, GuidePoint] = [
        at(element.x1.baseVal.value, element.y1.baseVal.value),
        at(element.x2.baseVal.value, element.y2.baseVal.value),
      ];
      return { x: box.x, y: box.y, width: box.width, height: box.height, line };
    }
  }
  let { x, y, right, bottom } = box;
  element.querySelectorAll("[data-guide-part]").forEach((part) => {
    const r = part.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    x = Math.min(x, r.x);
    y = Math.min(y, r.y);
    right = Math.max(right, r.right);
    bottom = Math.max(bottom, r.bottom);
  });
  return { x, y, width: right - x, height: bottom - y };
}

function useGuideRects(open: boolean, page: string, ids: string[]) {
  const [rects, setRects] = useState<GuideRects>({});
  const [viewport, setViewport] = useState({ width: window.innerWidth, height: window.innerHeight });
  const signature = ids.join("|");

  useLayoutEffect(() => {
    if (!open) return;

    // Looked up on every measure, not once: an element can mount a render
    // after the page that names it (the encounter's planet panel does).
    const find = () => ids.flatMap((id) => {
      const element = document.querySelector<Element>(`[data-guide="${id}"]`);
      return element ? [[id, element] as const] : [];
    });

    const measure = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
      setRects(Object.fromEntries(find().map(([id, element]) => [id, measureRect(element)])));
    };

    measure();
    const frame = requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    find().forEach(([, element]) => observer.observe(element));
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, page, signature]);

  return { rects, viewport };
}

export function circleRect(c: GuidePoint, r: number): GuideRect {
  return { x: c.x - r, y: c.y - r, width: r * 2, height: r * 2 };
}

/** An id of the form `a+b` names the box around both elements — two things that
 *  sit too close for two boxes, and are one thing. */
export function rectOf(id: string, rects: GuideRects): GuideRect | null {
  const parts = id.split("+").flatMap((part) => (rects[part] ? [rects[part]] : []));
  if (parts.length === 0) return null;
  if (parts.length === 1) return parts[0]!; // keeps a line's endpoints
  const x = Math.min(...parts.map((r) => r.x));
  const y = Math.min(...parts.map((r) => r.y));
  const right = Math.max(...parts.map((r) => r.x + r.width));
  const bottom = Math.max(...parts.map((r) => r.y + r.height));
  return { x, y, width: right - x, height: bottom - y };
}

/** A turned shape's `transform`, about its own centre. */
function turnOf(rect: GuideRect) {
  if (!rect.angle) return undefined;
  const c = center(rect);
  return `rotate(${rect.angle} ${c.x} ${c.y})`;
}

/** The axis-aligned box a shape occupies, for keeping notes off it. */
function boundsOf(rect: GuideRect): GuideRect {
  if (!rect.angle) return rect;
  const c = center(rect);
  const rad = (rect.angle * Math.PI) / 180;
  const w = Math.abs(rect.width * Math.cos(rad)) + Math.abs(rect.height * Math.sin(rad));
  const h = Math.abs(rect.width * Math.sin(rad)) + Math.abs(rect.height * Math.cos(rad));
  return { x: c.x - w / 2, y: c.y - h / 2, width: w, height: h };
}

/** Put a box's edges on half pixels so its 1px stroke stays crisp. */
export function crispRect(rect: GuideRect): GuideRect {
  return {
    x: Math.round(rect.x) + 0.5,
    y: Math.round(rect.y) + 0.5,
    width: Math.round(rect.width),
    height: Math.round(rect.height),
  };
}

/** The default shape: a padded, crisp box with the shared radius. */
export function boxShape(rect: GuideRect, padX = 6, padY = 5, radius = BOX_RADIUS): GuideShape {
  return {
    rect: crispRect({
      x: rect.x - padX,
      y: rect.y - padY,
      width: rect.width + padX * 2,
      height: rect.height + padY * 2,
    }),
    radius,
  };
}

/** A ring's path. Its stroke is drawn at twice the line's width and the rings'
 *  mask keeps the outer half, so the path sits half a pixel inside the shape
 *  and the line that shows lands on the shape's own edge. */
function ringOf({ rect, radius }: GuideShape): GuideShape {
  return {
    rect: { ...rect, x: rect.x + 0.5, y: rect.y + 0.5, width: rect.width - 1, height: rect.height - 1 },
    radius: Math.max(0, radius - 0.5),
  };
}

/** The stroke's pathLength: the perimeter rounded to whole dash periods, so
 *  the pattern meets itself with no seam. */
function dashPathLength(rect: GuideRect, radius: number) {
  const straight = 2 * (rect.width + rect.height) - 8 * radius;
  const perimeter = straight + 2 * Math.PI * radius;
  return Math.max(1, Math.round(perimeter / DASH_PERIOD)) * DASH_PERIOD;
}

export function center(rect: GuideRect): GuidePoint {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

function intersects(a: GuideRect, b: GuideRect, pad: number) {
  return (
    a.x < b.x + b.width + pad &&
    a.x + a.width + pad > b.x &&
    a.y < b.y + b.height + pad &&
    a.y + a.height + pad > b.y
  );
}

function candidateRect(focus: GuideRect, placement: GuidePlacement, size: GuideSize): GuideRect {
  const c = center(focus);
  let x = c.x - size.width / 2;
  let y = c.y - size.height / 2;
  if (placement === "top") y = focus.y - NOTE_GAP - size.height;
  if (placement === "bottom") y = focus.y + focus.height + NOTE_GAP;
  if (placement === "left") x = focus.x - NOTE_GAP - size.width;
  if (placement === "right") x = focus.x + focus.width + NOTE_GAP;
  return { x, y, ...size };
}

/** The centred candidate slid along its side until it just clears each
 *  obstacle it meets — down or up beside its target, left or right above or
 *  below it — so a note crowded off its natural spot steps aside instead of
 *  covering what is in the way. */
function slidRects(centred: GuideRect, side: GuidePlacement, obstacles: GuideRect[]): GuideRect[] {
  const beside = side === "left" || side === "right";
  return obstacles
    .filter((other) => intersects(centred, other, AVOID_PAD))
    .flatMap((other) =>
      beside
        ? [
            { ...centred, y: other.y + other.height + AVOID_PAD },
            { ...centred, y: other.y - AVOID_PAD - centred.height },
          ]
        : [
            { ...centred, x: other.x + other.width + AVOID_PAD },
            { ...centred, x: other.x - AVOID_PAD - centred.width },
          ],
    );
}

function clampRect(rect: GuideRect, viewport: GuideSize, within?: GuideRect): GuideRect {
  const inside = within
    ? {
        ...rect,
        x: Math.max(within.x, Math.min(rect.x, within.x + within.width - rect.width)),
        y: Math.max(within.y, Math.min(rect.y, within.y + within.height - rect.height)),
      }
    : rect;
  return {
    ...inside,
    x: Math.max(EDGE, Math.min(inside.x, viewport.width - inside.width - EDGE)),
    y: Math.max(EDGE, Math.min(inside.y, viewport.height - inside.height - EDGE_BOTTOM)),
  };
}

/** Pick the shortest clear connection among the centered and slid positions.
 *  Side preference breaks ties; every position stays inside the viewport, and
 *  inside `within` when the note has one. */
function placeNote(
  focus: GuideRect,
  order: GuidePlacement[],
  size: GuideSize,
  viewport: GuideSize,
  hard: GuideRect[],
  within?: GuideRect,
): { rect: GuideRect; side: GuidePlacement } {
  const bounds = boundsOf(focus);
  const clearOf = (rect: GuideRect, obstacles: GuideRect[]) =>
    !intersects(rect, bounds, 0) && !obstacles.some((other) => intersects(rect, other, AVOID_PAD));
  const candidates = order.flatMap((side) => {
    const centred = candidateRect(bounds, side, size);
    return [centred, ...slidRects(centred, side, hard)].map((candidate) => {
      const rect = clampRect(candidate, viewport, within);
      const [from, to] = routeLeader(focus, rect, side);
      return { rect, side, distance: Math.round(Math.hypot(to.x - from.x, to.y - from.y)) };
    });
  }).sort((a, b) => a.distance - b.distance);
  return candidates.find(({ rect }) => clearOf(rect, hard))
    ?? candidates.find(({ rect }) => clearOf(rect, []))
    ?? candidates[0]!;
}

/** The midpoint of a box's side — for a circle, its pole on that side. */
function sideMidpoint(rect: GuideRect, side: GuidePlacement): GuidePoint {
  const c = center(rect);
  if (side === "top") return { x: c.x, y: rect.y };
  if (side === "bottom") return { x: c.x, y: rect.y + rect.height };
  if (side === "left") return { x: rect.x, y: c.y };
  return { x: rect.x + rect.width, y: c.y };
}

/** A straight connection to the nearest point on the note. Aspect capsules
 *  use their midpoint, which stays on the line at every rotation; other
 *  targets use their facing edge. */
function routeLeader(focus: GuideRect, note: GuideRect, side: GuidePlacement): [GuidePoint, GuidePoint] {
  const from = focus.angle !== undefined ? center(focus) : sideMidpoint(focus, side);
  return [from, {
    x: Math.max(note.x, Math.min(from.x, note.x + note.width)),
    y: Math.max(note.y, Math.min(from.y, note.y + note.height)),
  }];
}

export function GuideOverlay({
  open,
  page,
  label,
  notes,
  overview,
  dimmed = true,
  shapes,
  openLabel,
  closeLabel,
  onOpen,
  onClose,
}: GuideOverlayProps): ReactElement {
  const mobile = useMobileLayout();
  const mobileCardRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const restoringFocus = useRef(false);
  const barRef = useRef<HTMLDivElement>(null);
  const noteRefs = useRef<Record<string, HTMLElement | null>>({});
  const [sizes, setSizes] = useState<Record<string, GuideSize>>({});
  const overviewRef = useRef<HTMLElement>(null);
  const [overviewSize, setOverviewSize] = useState<GuideSize | null>(null);
  const [barRect, setBarRect] = useState<GuideRect | null>(null);
  const maskId = `guide-mask-${useId().replace(/:/g, "")}`;
  const ringMaskId = `${maskId}-rings`;
  const close = useCallback(() => {
    playUISound("dismiss");
    onClose();
  }, [onClose]);

  const overviewAnchor = overview && "anchor" in overview ? overview.anchor : undefined;
  const overviewPlace = overview && "place" in overview ? overview.place : undefined;
  const litIds = useMemo(() => Array.from(new Set([
    ...(overview?.spotlights ?? []),
    ...notes.flatMap((note) => note.spotlights ?? [note.anchor]),
  ])), [notes, overview?.spotlights]);
  const ids = useMemo(
    () =>
      Array.from(
        new Set(
          [...litIds, ...notes.map((note) => note.anchor), ...(overviewAnchor ? [overviewAnchor] : [])]
            .flatMap((id) => id.split("+"))
            .concat(shapes?.measure ?? []),
        ),
      ),
    [notes, litIds, shapes, overviewAnchor],
  );
  const { rects, viewport } = useGuideRects(open, page, ids);

  // Bring the first explained target above the phone's fixed note card.
  // Only a new page scrolls; reading or previewing a value must not jump.
  const firstAnchor = (notes[0]?.anchor ?? overview?.spotlights?.[0])?.split("+")[0];
  useEffect(() => {
    if (!open || !mobile || !firstAnchor) return;
    const frame = requestAnimationFrame(() => {
      const target = document.querySelector(`[data-guide="${firstAnchor}"]`);
      const card = mobileCardRef.current;
      if (!target || !card) return;
      const rect = target.getBoundingClientRect();
      const top = (document.querySelector(".screen-settings-button")?.getBoundingClientRect().bottom ?? 56) + 16;
      const bottom = card.getBoundingClientRect().top - 16;
      const space = Math.max(0, bottom - top);
      const desiredTop = top + Math.max(0, (space - rect.height) / 2);
      window.scrollBy({ top: rect.top - desiredTop, behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, mobile, page, firstAnchor]);

  // Notes are as tall as their copy; positions come from the rendered size.
  // The bar sits over the screen top-left, so its box is measured too and
  // kept clear.
  useLayoutEffect(() => {
    if (!open) return;
    const next: Record<string, GuideSize> = {};
    let changed = false;
    for (const note of notes) {
      const element = noteRefs.current[note.key];
      if (!element) continue;
      const size = { width: element.offsetWidth, height: element.offsetHeight };
      next[note.key] = size;
      const prev = sizes[note.key];
      if (!prev || prev.width !== size.width || prev.height !== size.height) changed = true;
    }
    if (changed) setSizes(next);

    const box = overviewRef.current;
    if (box && (overviewSize?.width !== box.offsetWidth || overviewSize?.height !== box.offsetHeight)) {
      setOverviewSize({ width: box.offsetWidth, height: box.offsetHeight });
    }

    const bar = barRef.current?.getBoundingClientRect();
    if (bar) {
      const rect = { x: bar.x, y: bar.y, width: bar.width, height: bar.height };
      if (
        !barRect ||
        barRect.x !== rect.x || barRect.y !== rect.y ||
        barRect.width !== rect.width || barRect.height !== rect.height
      ) setBarRect(rect);
    }
  });

  const layout = useMemo(() => {
    const shapeOf = (id: string): GuideShape | null => {
      const custom = shapes?.shape?.(id, rects);
      if (custom) return custom;
      const rect = rectOf(id, rects);
      return rect ? boxShape(rect) : null;
    };
    const spots = litIds.flatMap((id) => {
      const shape = shapeOf(id);
      return shape ? [{ id, ...shape }] : [];
    });
    const under = overviewAnchor ? rectOf(overviewAnchor, rects) : null;
    const boxSize = overviewSize ?? { width: OVERVIEW_WIDTH, height: NOTE_HEIGHT };
    const corner = overviewPlace?.(rects, boxSize);
    const overviewRect: GuideRect | null = under
      ? { x: center(under).x - boxSize.width / 2, y: under.y + under.height + OVERVIEW_GAP, ...boxSize }
      : corner
        ? clampRect({ ...corner, ...boxSize }, viewport)
        : null;
    const hard: GuideRect[] = [
      ...(barRect ? [barRect] : []),
      ...(overviewRect ? [overviewRect] : []),
      ...spots.flatMap((spot) => [
        ...(!spot.lift ? [boundsOf(spot.rect)] : []),
        ...(spot.obstacles ?? []),
      ]),
      ...(shapes?.avoid?.(rects) ?? []),
    ];
    const placed = notes.flatMap((note) => {
      const anchor = rectOf(note.anchor, rects);
      const focus = shapeOf(note.anchor);
      if (!anchor || !focus) return [];
      const from = note.placement === "outward" ? shapes?.outwardFrom?.(note.anchor, rects) : undefined;
      const within = note.placement === "inward" ? shapes?.inwardWithin?.(note.anchor, rects) : undefined;
      const order = from ? outwardOrder(from, center(anchor))
        : within ? outwardOrder(center(anchor), center(within))
        : ORDER[note.placement === "outward" || note.placement === "inward" ? "top" : note.placement];
      const size = sizes[note.key] ?? { width: NOTE_WIDTH, height: NOTE_HEIGHT };
      const focusBounds = boundsOf(focus.rect);
      const { rect, side } = placeNote(focus.rect, order, size, viewport, hard, within);
      hard.push(rect);
      // A note the search had to drop onto its own target gets no leader.
      const leader = intersects(rect, focusBounds, 0) ? null : routeLeader(focus.rect, rect, side);
      return [{ note, rect, leader }];
    });
    return { spots, placed, overviewRect };
  }, [notes, litIds, rects, sizes, viewport, shapes, barRect, overviewAnchor, overviewPlace, overviewSize]);

  useEffect(() => {
    if (!open) return;
    // Focus lands on the bar itself, not a button: a button focused by
    // script wears its keyboard ring, and the pill would open with one on.
    const frame = requestAnimationFrame(() => barRef.current?.focus());

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      if (!event.repeat) close();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      requestAnimationFrame(() => {
        restoringFocus.current = true;
        triggerRef.current?.focus();
        restoringFocus.current = false;
      });
    };
  }, [open, close]);

  if (!open) {
    return (
      <button
        ref={triggerRef}
        type="button"
        className="screen-help-button"
        aria-label={openLabel}
        onPointerEnter={playHoverSound}
        onFocus={(event) => { if (!restoringFocus.current) playFocusSound(event); }}
        onClick={(event) => {
          event.stopPropagation();
          playUISound("select");
          onOpen();
        }}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true" focusable="false">
          <path d="M8 8a4 4 0 0 1 8 0c0 3-4 3-4 6" />
          <circle cx="12" cy="18" r="0.85" fill="currentColor" stroke="none" />
        </svg>
      </button>
    );
  }

  const paged = notes.length > 0 || litIds.length > 0;
  const rings = layout.spots.filter((spot) => !spot.lift).map((spot) => ({ id: spot.id, ...ringOf(spot) }));

  return createPortal(
    // A click on the guide's own controls is not a click on the screen: React
    // would otherwise bubble it out of the portal to the screen's handlers.
    <div className="guide-overlay" role="region" aria-label={label} onClick={(event) => event.stopPropagation()}>
      {paged && (
        <>
          <svg
            className="guide-veil"
            viewBox={`0 0 ${viewport.width} ${viewport.height}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {dimmed && (
              <>
                <defs>
                  <mask id={maskId} maskUnits="userSpaceOnUse">
                    <rect width={viewport.width} height={viewport.height} fill="white" />
                    {layout.spots.map(({ id, rect, radius }) => (
                      <rect
                        key={id}
                        x={rect.x}
                        y={rect.y}
                        width={rect.width}
                        height={rect.height}
                        rx={radius}
                        transform={turnOf(rect)}
                        fill="black"
                      />
                    ))}
                  </mask>
                </defs>
                <rect
                  width={viewport.width}
                  height={viewport.height}
                  fill="rgba(11, 10, 15, 0.64)"
                  mask={`url(#${maskId})`}
                />
              </>
            )}
            {/* The mask hides every ring inside its own shape and inside any
                other ringed shape, so shapes that overlap share one outline. */}
            <defs>
              <mask id={ringMaskId} maskUnits="userSpaceOnUse">
                <rect width={viewport.width} height={viewport.height} fill="white" />
                {rings.map(({ id, rect, radius }) => (
                  <rect
                    key={id}
                    x={rect.x}
                    y={rect.y}
                    width={rect.width}
                    height={rect.height}
                    rx={radius}
                    transform={turnOf(rect)}
                    fill="black"
                  />
                ))}
              </mask>
            </defs>
            <g className="guide-rings">
              <g mask={`url(#${ringMaskId})`}>
                {rings.map(({ id, rect, radius }) => (
                  <rect
                    key={id}
                    className="guide-ring"
                    x={rect.x}
                    y={rect.y}
                    width={rect.width}
                    height={rect.height}
                    rx={radius}
                    transform={turnOf(rect)}
                    pathLength={dashPathLength(rect, radius)}
                  />
                ))}
              </g>
            </g>
            {layout.placed.map(({ note, leader }) => leader && (
              <polyline
                key={note.key}
                className="guide-leader"
                points={leader.map((p) => `${p.x},${p.y}`).join(" ")}
              />
            ))}
          </svg>

          <div className="guide-notes" aria-live="polite">
            {layout.placed.map(({ note, rect }, index) => (
              <section
                key={note.key}
                ref={(element) => { noteRefs.current[note.key] = element; }}
                className="guide-note"
                style={{ left: rect.x, top: rect.y, animationDelay: `${index * 55}ms` }}
              >
                <div className="guide-note-label">{note.label}</div>
                <div className="guide-note-body">{note.body}</div>
              </section>
            ))}
          </div>
        </>
      )}

      {overview && layout.overviewRect && (
        <section
          ref={overviewRef}
          className="guide-note guide-overview"
          style={{ left: layout.overviewRect.x, top: layout.overviewRect.y }}
        >
          <div className="guide-note-label">{overview.label}</div>
          <div className="guide-note-body">{overview.body}</div>
        </section>
      )}

      <div className="guide-controls">
        {/* Where the `?` was: the way out. */}
        <div className="guide-bar" ref={barRef} tabIndex={-1}>
          <button type="button" className="guide-close" onClick={close} onPointerEnter={playHoverSound} onFocus={playFocusSound} aria-label={closeLabel}>
            <span className="close-icon" aria-hidden="true">✕</span>
          </button>
        </div>

        {paged && (
          <section className="guide-mobile-card" ref={mobileCardRef} aria-live="polite">
            <div className="guide-note-label">{label}</div>
            {overview && (
              <div className="guide-mobile-entry">
                <span>{overview.label}</span>
                <div>{overview.body}</div>
              </div>
            )}
            {notes.map((note) => (
              <div key={note.key} className="guide-mobile-entry">
                <span>{note.label}</span>
                <div>{note.body}</div>
              </div>
            ))}
          </section>
        )}
      </div>
    </div>,
    document.body,
  );
}
