import { LeanAdapter } from "./adapter";

export {
  LeanAdapter,
  emptyReport,
  type CheckRequest,
  type Diagnostic,
  type Hole,
  type Report,
  type RuntimePhase,
  type RuntimeState,
  type Verdict,
} from "./adapter";
export {
  PackageError,
  formatBytes,
  type FailureKind,
  type Manifest,
  type ManifestFile,
} from "./manifest";

/** The adapter wired to the real dedicated worker. */
export function createLeanAdapter(manifestUrl = "/lean/manifest.json"): LeanAdapter {
  return new LeanAdapter(
    () => new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }),
    manifestUrl,
  );
}
