import { EXCHANGE } from "./exchange";

export const HOUSE_PREVIEW = {
  title: "The twelve houses · Preview",
  gallery: "Gallery",
  draftLink: "House drafts ↗",
  playDraft: "Play with draft houses ↗",
  exitDraft: "Draft houses · Back to game ↗",
  draftSeed: (seed: number) => `Draft · seed ${seed}`,
  sign: "House sign",
  startingLight: "Starting Light",
  light: EXCHANGE.light,
  healthy: "Healthy",
  injured: "Injured",
  redraw: "Redraw",
  reset: "Reset",
} as const;
