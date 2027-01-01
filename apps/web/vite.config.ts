import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// `SITE_BASE` is the path the site is served from. GitHub Pages serves a project site under
// `/<repo>/`, so the deploy workflow sets it to that prefix; a custom domain or a user site
// uses the default `/`. Every runtime URL in the app is derived from `import.meta.env.BASE_URL`,
// and the Lean package URL is resolved against the page, so only this value changes.
// Read through `globalThis` so this file needs no Node types in the app's tsconfig.
const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env;
const base = env?.SITE_BASE ?? "/";

export default defineConfig({
  base,
  plugins: [react()],
  // The Lean worker is a module worker; `new Worker(new URL(...), { type: "module" })`
  // in @lean-tour/lean-runtime works unchanged in dev and in the build.
  worker: { format: "es" },
  server: { host: "0.0.0.0", allowedHosts: true },
  build: { target: "es2022" },
});
