import {
  downloadFile,
  fetchManifest,
  PackageError,
  type Manifest,
} from "./manifest";
import { joinModuleParts, unpackPack } from "./pack";

/**
 * Loads the published Lean package into a Web Worker: downloads and verifies every file,
 * unpacks the `Init` library into the module's in-memory file system, starts Lean and imports
 * `Init` once (`judge_init`). Checking answers is then one `judge_check` call each.
 */

type EmscriptenModule = {
  FS: {
    mkdir(path: string): void;
    writeFile(path: string, data: Uint8Array): void;
  };
  _malloc(size: number): number;
  _free(ptr: number): void;
  _judge_init(root: number, modules: number): number;
  _judge_check(request: number): number;
  _judge_free(ptr: number): void;
  UTF8ToString(ptr: number): string;
  stringToNewUTF8(text: string): number;
};

export interface Judge {
  manifest: Manifest;
  /** One `Judge.Request` as JSON in, one `Judge.Report` as JSON (or a plain error) out. */
  check(requestJson: string): string;
}

export interface LoadCallbacks {
  /** Transfer progress over all files, in bytes. */
  onProgress?(received: number, total: number): void;
  onPhase?(phase: "downloading" | "starting"): void;
}

export async function loadManifest(manifestUrl: string): Promise<{ manifest: Manifest; baseUrl: string }> {
  const manifest = await fetchManifest(manifestUrl);
  // `manifestUrl` is usually path-relative ("/lean/manifest.json"); resolve it against the
  // worker's own URL before deriving the directory the package files live in.
  const pageUrl = (globalThis as { location?: { href: string } }).location?.href ?? "http://localhost/";
  const absolute = new URL(manifestUrl, pageUrl);
  return { manifest, baseUrl: new URL(".", absolute).href };
}

export async function downloadAndStart(
  manifest: Manifest,
  baseUrl: string,
  callbacks: LoadCallbacks = {},
): Promise<Judge> {
  const byPath = new Map(manifest.files.map((f) => [f.path, f]));
  const total = manifest.files.reduce((sum, f) => sum + f.bytes, 0);
  let received = 0;
  const take = (path: string) => {
    const file = byPath.get(path);
    if (!file) throw new PackageError("integrity", `the manifest does not list ${path}`);
    return downloadFile(baseUrl, file, (n) => {
      callbacks.onProgress?.(received - file.bytes + n, total);
    }).then((data) => {
      received += file.bytes;
      callbacks.onProgress?.(received, total);
      return data;
    });
  };

  callbacks.onPhase?.("downloading");
  const [loaderSource, ...partData] = await Promise.all([
    take(manifest.loader),
    ...manifest.moduleParts.map(take),
  ]);
  const libraryPacks = manifest.files.filter((f) => f.role === "library").sort((a, b) => a.path.localeCompare(b.path));
  const packData = await Promise.all(libraryPacks.map((f) => take(f.path)));

  callbacks.onPhase?.("starting");
  const wasmUrl = URL.createObjectURL(
    new Blob([joinModuleParts(partData).slice().buffer as ArrayBuffer], { type: "application/wasm" }),
  );
  const loaderUrl = URL.createObjectURL(
    new Blob([loaderSource.slice().buffer as ArrayBuffer], { type: "text/javascript" }),
  );
  let createModule: (options: Record<string, unknown>) => Promise<EmscriptenModule>;
  try {
    const imported = (await import(/* @vite-ignore */ loaderUrl)) as {
      default: typeof createModule;
    };
    createModule = imported.default;
  } catch (cause) {
    throw new PackageError("startup", `the loader module does not load: ${messageOf(cause)}`);
  }
  const errors: string[] = [];
  let mod: EmscriptenModule;
  try {
    mod = await createModule({
      locateFile: () => wasmUrl,
      print: () => undefined,
      printErr: (line: string) => errors.push(line),
    });
  } catch (cause) {
    throw failureOf(cause, errors);
  }

  for (const data of packData) {
    for (const [path, bytes] of unpackPack(data)) {
      writeFile(mod, `/lean/${path}`, bytes);
    }
  }

  const initError = call(mod, "_judge_init", ["/lean", manifest.modules.join("\n")]);
  if (initError !== null) {
    throw new PackageError(
      "startup",
      initError === "" ? `Lean did not start (no message). ${errors.slice(-3).join(" ")}` : initError,
    );
  }

  return {
    manifest,
    check(requestJson: string): string {
      try {
        const out = call(mod, "_judge_check", [requestJson]);
        if (out === null) {
          return JSON.stringify({ verdict: "indeterminate", detail: "the judge returned nothing" });
        }
        return out;
      } catch (cause) {
        if (isMemoryFailure(cause)) {
          // A trapped module cannot be trusted again; the adapter restarts the worker.
          throw new PackageError("memory", messageOf(cause));
        }
        return JSON.stringify({ verdict: "indeterminate", detail: messageOf(cause) });
      }
    },
  };
}

function writeFile(mod: EmscriptenModule, path: string, data: Uint8Array): void {
  const segments = path.split("/").filter(Boolean);
  let dir = "";
  for (const segment of segments.slice(0, -1)) {
    dir += `/${segment}`;
    try {
      mod.FS.mkdir(dir);
    } catch {
      // already there
    }
  }
  mod.FS.writeFile(path, data);
}

/**
 * Call an exported `char*`-in, `char*`-out judge function. Strings go through
 * `stringToNewUTF8`; a non-null result is the judge's error text, freed with `judge_free`.
 */
function call(mod: EmscriptenModule, fn: "_judge_init" | "_judge_check", args: string[]): string | null {
  const ptrs = args.map((a) => mod.stringToNewUTF8(a));
  try {
    const result = fn === "_judge_init" ? mod._judge_init(ptrs[0]!, ptrs[1]!) : mod._judge_check(ptrs[0]!);
    if (result === 0) return fn === "_judge_init" ? null : "";
    const text = mod.UTF8ToString(result);
    mod._judge_free(result);
    return text;
  } finally {
    for (const ptr of ptrs) mod._free(ptr);
  }
}

function messageOf(cause: unknown): string {
  return cause instanceof Error ? cause.message : String(cause);
}

function isMemoryFailure(cause: unknown): boolean {
  return /memory|out of bounds|OOM/i.test(messageOf(cause));
}

function failureOf(cause: unknown, errors: string[]): PackageError {
  if (cause instanceof PackageError) return cause;
  const kind = isMemoryFailure(cause) ? "memory" : "startup";
  const detail = errors.slice(-3).join(" ") || messageOf(cause);
  return new PackageError(kind, `Lean did not start: ${detail}`);
}
