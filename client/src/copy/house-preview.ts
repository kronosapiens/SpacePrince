import { EXCHANGE } from "./exchange";

export const HOUSE_PREVIEW = {
  title: "The twelve houses · Preview",
  gallery: "Gallery",
  draftLink: "House drafts ↗",
  draftSeed: (seed: number) => `Draft · seed ${seed}`,
  startingLight: "Starting Light",
  light: EXCHANGE.light,
  healthy: "Healthy",
  injured: "Injured",
  redraw: "Redraw",
  reset: "Reset",
} as const;
