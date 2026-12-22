import { gunzipSync } from "fflate";
import { PackageError } from "./manifest";

/**
 * A library pack: a 4-byte little-endian header length, a JSON index of `[path, bytes]`,
 * then the files' bytes concatenated. The browser reads only the parts of `Init` that import
 * at `level := .exported` needs: `.olean`, `.ir.sig` and `.ir` (see `lean/Judge.lean`).
 */
export function unpackPack(gzipped: Uint8Array): Map<string, Uint8Array> {
  let data: Uint8Array;
  try {
    data = gunzipSync(gzipped);
  } catch (cause) {
    throw new PackageError("integrity", `a library pack is not gzip data: ${String(cause)}`);
  }
  if (data.byteLength < 4) {
    throw new PackageError("integrity", "a library pack is truncated");
  }
  const headerBytes = new DataView(data.buffer, data.byteOffset, 4).getUint32(0, true);
  let index: [string, number][];
  try {
    index = JSON.parse(new TextDecoder().decode(data.subarray(4, 4 + headerBytes))) as [
      string,
      number,
    ][];
  } catch {
    throw new PackageError("integrity", "a library pack has a broken index");
  }
  const files = new Map<string, Uint8Array>();
  let offset = 4 + headerBytes;
  for (const [path, length] of index) {
    files.set(path, data.slice(offset, offset + length));
    offset += length;
  }
  if (offset !== data.byteLength) {
    throw new PackageError("integrity", "a library pack's index does not cover its bytes");
  }
  return files;
}

/** The WebAssembly module: gzip chunks concatenated back into one binary. */
export function joinModuleParts(parts: Uint8Array[]): Uint8Array {
  const chunks = parts.map((part) => {
    try {
      return gunzipSync(part);
    } catch (cause) {
      throw new PackageError("integrity", `a module part is not gzip data: ${String(cause)}`);
    }
  });
  const total = chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}
