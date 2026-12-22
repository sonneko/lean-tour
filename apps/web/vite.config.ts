import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // The Lean worker is a module worker; `new Worker(new URL(...), { type: "module" })`
  // in @lean-tour/lean-runtime works unchanged in dev and in the build.
  worker: { format: "es" },
  server: { host: "0.0.0.0", allowedHosts: true },
  build: { target: "es2022" },
});
