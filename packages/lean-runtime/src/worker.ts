/// <reference lib="webworker" />
/**
 * The dedicated Lean worker. It owns the module and the imported `Init` environment;
 * the page talks to it with `postMessage` only. Protocol:
 *
 *   in:  { type: "init", manifestUrl }  { type: "begin" }  { type: "check", id, request }
 *        { type: "clearCache" }
 *   out: { type: "manifest", manifest }   (init pauses here, so the page can show the size)
 *        { type: "progress", received, total, phase }
 *        { type: "ready", manifest }
 *        { type: "failed", kind, message }
 *        { type: "result", id, report }  { type: "cleared" }  { type: "pong" }
 */
import {
  clearPackageCache,
  PackageError,
  type FailureKind,
  type Manifest,
} from "./manifest";
import { downloadAndStart, loadManifest, type Judge } from "./loader";

type InMessage =
  | { type: "init"; manifestUrl: string }
  | { type: "begin" }
  | { type: "check"; id: number; request: string }
  | { type: "clearCache" }
  | { type: "ping" };

const ctx = self as unknown as DedicatedWorkerGlobalScope;
let judge: Judge | undefined;
let pending:
  | { manifest: Manifest; baseUrl: string }
  | undefined;

function post(message: Record<string, unknown>): void {
  ctx.postMessage(message);
}

function fail(cause: unknown): void {
  if (cause instanceof PackageError) {
    post({ type: "failed", kind: cause.kind, message: cause.message });
  } else {
    post({
      type: "failed",
      kind: "startup" satisfies FailureKind,
      message: cause instanceof Error ? cause.message : String(cause),
    });
  }
}

ctx.onmessage = (event: MessageEvent<InMessage>) => {
  const message = event.data;
  void (async () => {
    try {
      switch (message.type) {
        case "ping":
          post({ type: "pong" });
          break;
        case "clearCache":
          await clearPackageCache();
          post({ type: "cleared" });
          break;
        case "init": {
          judge = undefined;
          pending = await loadManifest(message.manifestUrl);
          post({ type: "manifest", manifest: pending.manifest });
          break;
        }
        case "begin": {
          if (!pending) throw new PackageError("startup", "download requested before the manifest");
          judge = await downloadAndStart(pending.manifest, pending.baseUrl, {
            onPhase: (phase) => post({ type: "progress", phase, received: 0, total: pending!.manifest.transferBytes }),
            onProgress: (received, total) => post({ type: "progress", phase: "downloading", received, total }),
          });
          post({ type: "ready", manifest: judge.manifest });
          break;
        }
        case "check": {
          if (!judge) throw new PackageError("startup", "checked before Lean started");
          let report: unknown;
          try {
            report = JSON.parse(judge.check(message.request)) as unknown;
          } catch {
            report = { verdict: "indeterminate", detail: "the judge's answer was not JSON" };
          }
          post({ type: "result", id: message.id, report });
          break;
        }
      }
    } catch (cause) {
      if (cause instanceof PackageError && cause.kind === "memory") {
        judge = undefined;
        pending = undefined;
      }
      fail(cause);
    }
  })();
};
