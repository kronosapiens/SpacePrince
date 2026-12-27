import { EXCHANGE } from "./exchange";

export const HOUSE_PREVIEW = {
  title: "The twelve houses · Preview",
  gallery: "Gallery",
  link: "The twelve houses ↗",
  seed: (seed: number) => `Seed ${seed}`,
  sign: "House sign",
  startingLight: "Starting Light",
  light: EXCHANGE.light,
  healthy: "Healthy",
  injured: "Injured",
  redraw: "Redraw",
  reset: "Reset",
} as const;
