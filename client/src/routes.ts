// Crossing this boundary reloads the app, so the router and the save slot agree.
export const DRAFT_BASE = "/draft";
export const DRAFT_HOUSES: boolean = import.meta.env.DEV && typeof window !== "undefined"
  && (window.location.pathname === DRAFT_BASE || window.location.pathname.startsWith(`${DRAFT_BASE}/`));

export const ROUTES = {
  // The whole game is two routes: the Title/menu, and a single state-derived
  // play surface (mint / map / encounter / end all derive from the active run;
  // see PlaySurface + screens.md). The Prince identity will live on /play as a
  // `?prince=` param once onchain.
  title: "/",
  play: "/play",
  index: "/__index",
  gallery: "/gallery",
  crossingPreview: "/gallery/crossing",
  housePreview: "/gallery/houses",
  token: "/token",
} as const;
