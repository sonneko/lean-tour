/**
 * The Lean package published next to the app: `lean/wasm/build.py` writes `manifest.json`
 * listing every file by content hash. The loader refuses to start on any mismatch.
 */

export interface ManifestFile {
  /**
   * Content-addressed file name, e.g. `init-0.a1b2c3d4e5f6.pack`. The bytes are gzip data but the
   * name has no `.gz`: some static servers would answer with `Content-Encoding: gzip` and the
   * browser would decompress them before the hash check.
   */
  path: string;
  bytes: number;
  sha256: string;
  role: "loader" | "module-part" | "library";
  /** Order of a module part or a library pack, 0-based. */
  part?: number;
  /** Size after decompression, for progress display. */
  unpacked?: number;
}

export interface Manifest {
  schema: 1;
  lean: { version: string; commit: string };
  emscripten: string;
  /** Hash of the judge, entry point, build script and patches that produced this package. */
  inputs: string;
  threads: boolean;
  licenses: string[];
  loader: string;
  /** The WebAssembly module, gzip-compressed chunks in order. */
  moduleParts: string[];
  /** Init modules to pass to the judge, one per line. */
  modules: string[];
  /** Total transfer size, shown to the learner before downloading. */
  transferBytes: number;
  files: ManifestFile[];
}

export type FailureKind = "network" | "manifest" | "integrity" | "startup" | "memory" | "cache";

export class PackageError extends Error {
  constructor(
    public kind: FailureKind,
    message: string,
  ) {
    super(message);
    this.name = "PackageError";
  }
}

/** Fetch and sanity-check the manifest. The manifest itself carries no hash: the files it names do. */
export async function fetchManifest(url: string): Promise<Manifest> {
  let response: Response;
  try {
    response = await fetch(url, { cache: "no-cache" });
  } catch (cause) {
    throw new PackageError("network", `cannot fetch ${url}: ${String(cause)}`);
  }
  if (!response.ok) {
    throw new PackageError("manifest", `${url} answered HTTP ${response.status}`);
  }
  let manifest: Manifest;
  try {
    manifest = (await response.json()) as Manifest;
  } catch {
    throw new PackageError("manifest", `${url} is not a manifest`);
  }
  if (
    manifest.schema !== 1 ||
    !Array.isArray(manifest.files) ||
    typeof manifest.loader !== "string" ||
    !Array.isArray(manifest.moduleParts) ||
    !Array.isArray(manifest.modules)
  ) {
    throw new PackageError("manifest", `${url} has an unexpected shape`);
  }
  return manifest;
}

export async function sha256Hex(data: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", data as BufferSource);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Download one package file, verifying its SHA-256 against the manifest.
 * Files are content-addressed and immutable, so they are kept in the Cache Storage API
 * and a restart does not download them again.
 */
export async function downloadFile(
  baseUrl: string,
  file: ManifestFile,
  onProgress?: (received: number) => void,
): Promise<Uint8Array> {
  const url = new URL(file.path, baseUrl).href;
  const cache = await caches.open("lean-package-v1").catch(() => undefined);
  if (cache) {
    const hit = await cache.match(url).catch(() => undefined);
    if (hit) {
      const data = new Uint8Array(await hit.arrayBuffer());
      if (data.byteLength === file.bytes && (await sha256Hex(data)) === file.sha256) {
        onProgress?.(file.bytes);
        return data;
      }
      await cache.delete(url).catch(() => undefined);
    }
  }
  let response: Response;
  try {
    response = await fetch(url);
  } catch (cause) {
    throw new PackageError("network", `cannot fetch ${file.path}: ${String(cause)}`);
  }
  if (!response.ok) {
    throw new PackageError("network", `${file.path} answered HTTP ${response.status}`);
  }
  const data = await readWithProgress(response, onProgress);
  if (data.byteLength !== file.bytes) {
    throw new PackageError(
      "integrity",
      `${file.path} is ${data.byteLength} bytes, the manifest says ${file.bytes}`,
    );
  }
  if ((await sha256Hex(data)) !== file.sha256) {
    throw new PackageError("integrity", `${file.path} does not match its SHA-256 in the manifest`);
  }
  if (cache) {
    await cache
      .put(url, new Response(data.slice().buffer as ArrayBuffer, {
        headers: { "Content-Type": "application/octet-stream" },
      }))
      .catch(() => undefined);
  }
  return data;
}

async function readWithProgress(
  response: Response,
  onProgress?: (received: number) => void,
): Promise<Uint8Array> {
  if (!response.body || !onProgress) {
    return new Uint8Array(await response.arrayBuffer());
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.byteLength;
    onProgress(received);
  }
  const out = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

export async function clearPackageCache(): Promise<void> {
  await caches.delete("lean-package-v1").catch(() => undefined);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KiB", "MiB", "GiB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(1)} ${units[unit]}`;
}
