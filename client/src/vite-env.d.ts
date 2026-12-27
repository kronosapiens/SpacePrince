/// <reference types="vite/client" />

/** The deployed commit, short form (vite.config.ts). */
declare const __COMMIT__: string;

declare module "*?raw" {
  const content: string;
  export default content;
}

declare module "*.yaml" {
  const passages: import("./data/chorus").ChorusPassage[];
  export default passages;
}
