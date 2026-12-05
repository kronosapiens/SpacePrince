import { defineConfig } from "vite";
import yaml from "@rollup/plugin-yaml";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { execSync } from "node:child_process";

// Vercel builds name the commit they deploy; local builds ask git.
const commit = (process.env.VERCEL_GIT_COMMIT_SHA ?? execSync("git rev-parse HEAD").toString()).trim().slice(0, 7);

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
  server: {
    fs: {
      allow: [".."],
    },
  },
  test: {
    environment: "jsdom",
    globals: false,
  } as any,
});
