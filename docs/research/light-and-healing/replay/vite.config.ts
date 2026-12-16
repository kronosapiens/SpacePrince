import { defineConfig } from "vite";
import yaml from "@rollup/plugin-yaml";
import react from "@vitejs/plugin-react";
import path from "node:path";


// Client version underlying the isolated replay.
const commit = "d8e3f1f";

export default defineConfig({
  plugins: [react(), yaml()],
  define: {
    __COMMIT__: JSON.stringify(commit),
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
