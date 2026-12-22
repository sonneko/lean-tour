#!/usr/bin/env python3
"""
Build the browser's Lean: the judge (`lean/Judge.lean`) and the part of Lean it needs, as one
WebAssembly module without threads, and the `Init` library it imports.

    python3 lean/wasm/build.py [--work DIR] [--out DIR] [STEP ...]

Steps, in order (all of them by default). Each reuses what an earlier run left in --work.

  source   fetch the Lean release named by `lean-toolchain` and apply `patches/`
  stage0   build the bootstrap compiler as a native 32-bit program: only a 32-bit Lean writes
           library files that a 32-bit WebAssembly module can load
  runtime  compile Lean's C++ runtime and kernel to WebAssembly
  library  compile the Lean modules the judge needs, to library files and to objects
  module   link the judge
  package  write the module, the packed library and `manifest.json` to --out

Needs Linux, Python 3.11, git, cmake, make, a compiler with 32-bit support, 32-bit libuv and
OpenSSL, and Emscripten (see `.github/workflows/lean-wasm.yml`). `EMSCRIPTEN` names its directory.
"""
import argparse
import concurrent.futures
import gzip
import hashlib
import json
import os
import re
import shlex
import shutil
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
LEAN_TAG = (REPO / "lean-toolchain").read_text().strip().split(":")[1]
LEAN_COMMIT = "611c117bfaf7b7ae1cfcf246ce6fba31e8f509e9"
JUDGE = REPO / "lean" / "Judge.lean"

# Netlify's CDN does not take well to files over 10 MB, so the library is cut into packs below that.
PACK_BYTES = 9_000_000

BIT32 = "-m32 -msse2 -mfpmath=sse"
STAGE0_OPTIONS = {
    "STAGE": "0",
    "CMAKE_BUILD_TYPE": "Release",
    "USE_GITHASH": "OFF",
    "USE_GMP": "OFF",
    "USE_MIMALLOC": "OFF",
    "MMAP": "OFF",
    "CCACHE": "OFF",
    "USE_LAKE": "ON",
    "INSTALL_LEANTAR": "OFF",
    "INSTALL_CADICAL": "OFF",
    "CMAKE_C_FLAGS": "-m32",
    "LEAN_EXTRA_CXX_FLAGS": f"{BIT32} -DLEAN_DEFAULT_THREAD_STACK_SIZE=33554432",
    "LEANC_OPTS": f"-O2 {BIT32}",
    "LEAN_EXTRA_LINKER_FLAGS": "-m32",
}
RUNTIME_OPTIONS = {
    "STAGE": "1",
    "CMAKE_BUILD_TYPE": "Release",
    "USE_GITHASH": "OFF",
    "USE_GMP": "OFF",
    "USE_MIMALLOC": "OFF",
    "MMAP": "OFF",
    "CCACHE": "OFF",
    "USE_LAKE": "OFF",
    "INSTALL_LEANTAR": "OFF",
    "INSTALL_CADICAL": "OFF",
    "MULTI_THREAD": "OFF",
    "CMAKE_C_COMPILER_WORKS": "1",
    "PREV_STAGE_CMAKE_EXECUTABLE_SUFFIX": "",
}


def run(*command, cwd=None, env=None):
    print("+", shlex.join(map(str, command)), flush=True)
    subprocess.run([str(c) for c in command], cwd=cwd, check=True, env=env)


def strip_comments(text: str) -> str:
    """Lean source without its comments; block comments nest."""
    out, i, depth = [], 0, 0
    while i < len(text):
        pair = text[i:i + 2]
        if depth:
            if pair == "/-":
                depth += 1
                i += 2
            elif pair == "-/":
                depth -= 1
                i += 2
            else:
                i += 1
        elif pair == "/-":
            depth = 1
            i += 2
        elif pair == "--":
            end = text.find("\n", i)
            i = len(text) if end < 0 else end
        elif text[i] == '"':
            end = i + 1
            while end < len(text) and text[end] != '"':
                end += 2 if text[end] == "\\" else 1
            out.append(text[i:end + 1])
            i = end + 1
        else:
            out.append(text[i])
            i += 1
    return "".join(out)


def imports(source: Path):
    """The modules a Lean file imports, `Init` included unless it is a `prelude`."""
    found, prelude = [], False
    for line in strip_comments(source.read_text()).splitlines():
        line = line.strip()
        if not line:
            continue
        match = re.match(r"(?:public\s+)?(?:meta\s+)?import\s+(?:all\s+)?([A-Za-z0-9_.]+)", line)
        if match:
            found.append(match[1])
        elif line in ("module", "prelude", "module prelude"):
            prelude |= "prelude" in line
        else:
            break
    return found if prelude else found + ["Init"]


class Build:
    def __init__(self, work: Path, out: Path, jobs: int):
        self.out, self.jobs = out, jobs
        self.lean = work / "lean4"
        self.stage0_dir = work / "build0"
        self.runtime_dir = work / "build1"
        self.olean = work / "library"
        self.objects = work / "objects"
        found_em = os.environ.get("EMSCRIPTEN") or (
            str(Path(shutil.which("emcc")).parent) if shutil.which("emcc") else "/emscripten-is-not-set")
        self.emscripten = Path(found_em)
        self.modules = {}

    # -- the compiler and the runtime --------------------------------------------------------------

    def source(self):
        if not (self.lean / ".git").exists():
            run("git", "clone", "--quiet", "--depth", "1", "--branch", LEAN_TAG,
                "https://github.com/leanprover/lean4", self.lean)
        commit = subprocess.run(["git", "-C", self.lean, "rev-parse", "HEAD"], check=True,
                                capture_output=True, text=True).stdout.strip()
        if commit != LEAN_COMMIT:
            sys.exit(f"{LEAN_TAG} is {commit}, not {LEAN_COMMIT}")
        applied = self.lean / ".git" / "lean-tour-patches"
        patches = sorted((HERE / "patches").glob("*.patch"))
        digest = hashlib.sha256(b"".join(p.read_bytes() for p in patches)).hexdigest()
        if applied.exists() and applied.read_text() == digest:
            return
        run("git", "-C", self.lean, "checkout", "--quiet", "--force", "HEAD", "--", ".")
        for patch in patches:
            run("git", "-C", self.lean, "apply", patch)
        applied.write_text(digest)

    def configure(self, source: Path, build: Path, options: dict):
        if not (build / "CMakeCache.txt").exists():
            build.mkdir(parents=True, exist_ok=True)
            run("cmake", "-G", "Unix Makefiles", source,
                *[f"-D{key}={value}" for key, value in options.items()], cwd=build)

    def stage0(self):
        options = dict(STAGE0_OPTIONS)
        options["CMAKE_C_COMPILER"] = os.environ.get("CC32", "clang")
        options["CMAKE_CXX_COMPILER"] = os.environ.get("CXX32", "clang++")
        options["PKG_CONFIG_EXECUTABLE"] = os.environ.get(
            "PKG_CONFIG32", shutil.which("i386-linux-gnu-pkg-config") or "pkg-config")
        if libdir := os.environ.get("LEAN_32_LIBDIR"):
            options["CMAKE_LIBRARY_PATH"] = libdir
        self.configure(self.lean / "stage0" / "src", self.stage0_dir, options)
        run("make", f"-j{self.jobs}", "lean", cwd=self.stage0_dir)

    def runtime(self):
        self.configure(self.lean / "src", self.runtime_dir, RUNTIME_OPTIONS | {
            "PREV_STAGE": self.stage0_dir,
            "CMAKE_AR": self.emscripten / "emar",
            "CMAKE_TOOLCHAIN_FILE":
                self.emscripten / "cmake" / "Modules" / "Platform" / "Emscripten.cmake"})
        run("make", f"-j{self.jobs}", "leanrt", "leancpp", cwd=self.runtime_dir)

    # -- the library ----------------------------------------------------------------------------------

    def path(self, module: str) -> Path:
        return JUDGE if module == "Judge" else self.lean / "src" / (module.replace(".", "/") + ".lean")

    def closure(self):
        """module -> its imports, for everything the judge needs"""
        if not self.modules:
            todo = ["Judge"]
            while todo:
                module = todo.pop()
                if module not in self.modules:
                    self.modules[module] = imports(self.path(module))
                    todo += self.modules[module]
        return self.modules

    def files(self, module: str):
        base = module.replace(".", "/")
        return self.olean / f"{base}.olean", self.objects / f"{base}.c", self.objects / f"{base}.o"

    def library(self):
        modules = self.closure()
        lean = self.stage0_dir / "bin" / "lean"
        clang = self.compiler()
        env = {**os.environ, "LEAN_PATH": str(self.olean)}
        done, total, start = 0, 2 * len(modules), time.time()

        def elaborate(module):
            olean, c, _ = self.files(module)
            source = self.path(module)
            newest = max([source.stat().st_mtime, lean.stat().st_mtime] +
                         [self.files(m)[0].stat().st_mtime for m in modules[module]])
            if c.exists() and olean.exists() and olean.stat().st_mtime > newest:
                return
            olean.parent.mkdir(parents=True, exist_ok=True)
            c.parent.mkdir(parents=True, exist_ok=True)
            root = JUDGE.parent if module == "Judge" else self.lean / "src"
            subprocess.run([lean, "-Dinterpreter.prefer_native=false", "-o", olean, "-c", f"{c}.new",
                            source.relative_to(root)], cwd=root, env=env, check=True)
            os.replace(f"{c}.new", c)

        def compile_c(module):
            _, c, o = self.files(module)
            if not o.exists() or o.stat().st_mtime < c.stat().st_mtime:
                subprocess.run([*clang, "-Oz", "-DNDEBUG", "-ffp-contract=off", "-w", "-c", c,
                                "-o", f"{o}.new"], check=True)
                os.replace(f"{o}.new", o)

        # `elaborate` a module after its imports, then `compile_c` it
        waiting = {m: set(deps) for m, deps in modules.items()}
        users = {}
        for module, deps in modules.items():
            for dep in set(deps):
                users.setdefault(dep, []).append(module)
        with concurrent.futures.ThreadPoolExecutor(self.jobs) as pool:
            running = {pool.submit(elaborate, m): (elaborate, m) for m, w in waiting.items() if not w}
            while running:
                finished, _ = concurrent.futures.wait(
                    running, return_when=concurrent.futures.FIRST_COMPLETED)
                for future in finished:
                    step, module = running.pop(future)
                    future.result()
                    done += 1
                    if done % 50 == 0 or done == total:
                        print(f"library: {done}/{total} after {time.time() - start:.0f} s", flush=True)
                    if step is compile_c:
                        continue
                    running[pool.submit(compile_c, module)] = (compile_c, module)
                    for user in users.get(module, []):
                        waiting[user].discard(module)
                        if not waiting[user]:
                            running[pool.submit(elaborate, user)] = (elaborate, user)

    def compiler(self):
        """The clang command behind `emcc`; calling it directly saves a Python start per file."""
        flags = subprocess.run([self.emscripten / "emcc", "--cflags"], check=True,
                               capture_output=True, text=True).stdout.split()
        found = subprocess.run([self.emscripten / "em-config", "LLVM_ROOT"], check=True,
                               capture_output=True, text=True).stdout.strip()
        return [f"{found}/clang", *flags, f"-I{self.runtime_dir / 'include'}"]

    # -- the module ----------------------------------------------------------------------------------

    def symbol_table(self, target: Path):
        """
        The interpreter's view of compiled code: a sorted table from symbol to address. It holds the
        compiled `Init` library and the runtime functions `Init` declares `@[extern]`, since imported
        code can refer to nothing else.
        """
        sys.path.insert(0, str(self.lean / "script"))
        from wasm_symbols import archive_members, declaration, wasm_symbols
        init = [m for m in self.closure() if m == "Init" or m.startswith("Init.")]
        table = {}
        for module in init:
            table |= wasm_symbols(self.files(module)[2].read_bytes())
        externs = set()
        for module in init:
            externs |= set(re.findall(r'"(lean_\w+)"', self.path(module).read_text()))
        for archive in ("libleanrt.a", "libleancpp.a"):
            for _, data in archive_members(self.runtime_dir / "lib" / "lean" / archive):
                table |= {n: t for n, t in (wasm_symbols(data) or {}).items() if n in externs}
        names = sorted(table)
        target.write_text("\n".join([
            "#include <string.h>",
            *[declaration(n, table[n]) for n in names],
            "static const struct { char const * name; void * address; } table[] = {",
            *[f'    {{"{n}", (void *){"&" if table[n] is not None else ""}{n}}},' for n in names],
            "};",
            "void * lean_lookup_native_symbol(char const * name) {",
            "    size_t low = 0, high = sizeof table / sizeof table[0];",
            "    while (low < high) {",
            "        size_t middle = low + (high - low) / 2;",
            "        int order = strcmp(name, table[middle].name);",
            "        if (order == 0) return table[middle].address;",
            "        if (order < 0) high = middle; else low = middle + 1;",
            "    }",
            "    return 0;",
            "}", ""]))
        print(f"module: {len(names)} symbols for the interpreter", flush=True)

    def module(self):
        work = self.objects / "module"
        work.mkdir(parents=True, exist_ok=True)
        self.symbol_table(work / "symbols.c")
        run(*self.compiler(), "-Oz", "-w", "-c", work / "symbols.c", "-o", work / "symbols.o")
        include = [self.runtime_dir / "include", self.lean / "src",
                   self.runtime_dir / "libuv" / "src" / "libuv" / "include"]
        run(self.emscripten / "em++", "-std=c++20", "-O2", "-DNDEBUG", "-DLEAN_EMSCRIPTEN",
            "-fwasm-exceptions", *[f"-I{i}" for i in include], "-c", HERE / "module.cpp",
            "-o", work / "module.o")
        # an archive, so that only the members something refers to are linked
        archive = work / "libjudge.a"
        archive.unlink(missing_ok=True)
        members = work / "members"
        members.write_text("\n".join(str(self.files(m)[2]) for m in self.closure()))
        run(self.emscripten / "emar", "rcs", archive, f"@{members}")
        log = work / "link.log"
        command = [
            self.emscripten / "em++", work / "module.o", work / "symbols.o", archive,
            self.runtime_dir / "lib" / "lean" / "libleancpp.a", archive,
            self.runtime_dir / "lib" / "lean" / "libleanrt.a",
            self.runtime_dir / "libuv" / "src" / "libuv" / "libuv.a",
            "-O2", "-fwasm-exceptions", "--no-entry",
            "-sMODULARIZE=1", "-sEXPORT_ES6=1", "-sENVIRONMENT=worker,node", "-sEXIT_RUNTIME=0",
            "-sFORCE_FILESYSTEM=1",
            # Lean recurses deeply, and Emscripten's default stack is 64 KB
            "-sSTACK_SIZE=32MB", "-sINITIAL_MEMORY=256MB", "-sALLOW_MEMORY_GROWTH=1",
            "-sMAXIMUM_MEMORY=2GB",
            "-sEXPORTED_FUNCTIONS=_judge_init,_judge_check,_judge_free,_malloc,_free",
            "-sEXPORTED_RUNTIME_METHODS=FS,UTF8ToString,stringToNewUTF8",
            "-o", work / "judge.mjs"]
        print("+", shlex.join(map(str, command)), flush=True)
        with log.open("w") as f:
            code = subprocess.run(command, stdout=f, stderr=subprocess.STDOUT).returncode
        text = log.read_text()
        print(text[:8000], flush=True)
        # wasm-ld replaces a call whose signature differs from the definition with a trap
        if code or "signature mismatch" in text:
            sys.exit(f"the link failed; see {log}")

    # -- the package ---------------------------------------------------------------------------------

    def package(self):
        shutil.rmtree(self.out, ignore_errors=True)
        self.out.mkdir(parents=True)
        files = []

        def publish(name: str, data: bytes, **about):
            """Write `data` under a name that changes with its content."""
            digest = hashlib.sha256(data).hexdigest()
            stem, suffix = name.split(".", 1)
            file = f"{stem}.{digest[:16]}.{suffix}"
            (self.out / file).write_bytes(data)
            files.append({"path": file, "bytes": len(data), "sha256": digest, **about})
            return file

        work = self.objects / "module"
        loader = publish("judge.mjs", (work / "judge.mjs").read_bytes(), role="loader")
        # The module too is cut into packs: Netlify's CDN does not take well to files over 10 MB.
        # Pack files are gzip data under opaque names, never `*.gz`: some static servers
        # (e.g. sirv/Vite) answer `*.gz` requests with `Content-Encoding: gzip`, and browsers
        # then transparently decompress and the bytes no longer match the manifest.
        wasm = (work / "judge.wasm").read_bytes()
        parts = []
        for index, start in enumerate(range(0, len(wasm), PACK_BYTES)):
            chunk = wasm[start:start + PACK_BYTES]
            parts.append(publish(f"judge-part{index}.wasmpart", gzip.compress(chunk, 9, mtime=0),
                                 role="module-part", part=index, unpacked=len(chunk)))

        # `Init` as an importing `module` sees it: the public part and the interpreter's code
        members = []
        for module in sorted(m for m in self.closure() if m == "Init" or m.startswith("Init.")):
            base = module.replace(".", "/")
            members += [f"{base}.olean", f"{base}.ir.sig", f"{base}.ir"]
        pack, index, count = b"", [], 0

        def flush():
            nonlocal pack, index, count
            header = json.dumps(index, separators=(",", ":")).encode()
            data = len(header).to_bytes(4, "little") + header + pack
            publish(f"init-{count}.pack", gzip.compress(data, 9, mtime=0), role="library",
                    unpacked=len(data))
            pack, index, count = b"", [], count + 1

        for member in members:
            data = (self.olean / member).read_bytes()
            # Library files compress to roughly 40% here (oleans and IR alike), so flush
            # well before the compressed pack could reach PACK_BYTES.
            if pack and len(pack) + len(data) > 2 * PACK_BYTES:
                flush()
            index.append([member, len(data)])
            pack += data
        flush()
        inputs = hashlib.sha256()
        for path in [JUDGE, HERE / "module.cpp", HERE / "build.py",
                     *sorted((HERE / "patches").glob("*.patch"))]:
            inputs.update(path.read_bytes())
        manifest = {
            "schema": 1,
            "lean": {"version": LEAN_TAG, "commit": LEAN_COMMIT},
            "emscripten": (self.emscripten / "emscripten-version.txt").read_text().strip().strip('"'),
            "inputs": inputs.hexdigest(),
            "threads": False,
            "modules": sorted(m for m in self.closure() if m == "Init" or m.startswith("Init.")),
            "licenses": ["Apache-2.0 (Lean 4)", "MIT (libuv, Emscripten)"],
            "loader": loader,
            "moduleParts": parts,
            "transferBytes": sum(f["bytes"] for f in files),
            "files": files,
        }
        (self.out / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
        print(json.dumps(manifest, indent=1), flush=True)
        over = [f["path"] for f in files if f["bytes"] > PACK_BYTES]
        if over:
            sys.exit(f"too large for the CDN: {over}")


STEPS = ["source", "stage0", "runtime", "library", "module", "package"]


def main():
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--work", type=Path, default=REPO / ".lean-wasm")
    parser.add_argument("--out", type=Path, default=REPO / "apps" / "web" / "public" / "lean")
    parser.add_argument("--jobs", type=int, default=os.cpu_count())
    parser.add_argument("steps", nargs="*", metavar="STEP")
    args = parser.parse_args()
    if unknown := set(args.steps) - set(STEPS):
        parser.error(f"unknown step: {', '.join(sorted(unknown))}")
    build = Build(args.work.resolve(), args.out.resolve(), args.jobs)
    for step in args.steps or STEPS:
        print(f"== {step}", flush=True)
        getattr(build, step)()


if __name__ == "__main__":
    main()
