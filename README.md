# Proof from Terms (lean-tour)

A static web app for learning formal proof: learners write **proof terms** (and, in
chapters 7–8 only, tactic blocks), and real Lean 4
(parser, elaborator and kernel, compiled to WebAssembly) checks them **in a Web Worker on
their own device**. No proof server, proxy or checking API exists, and proof text never
leaves the browser. Available in Japanese and English.

Current content: 10 chapters, 136 problems. Chapters 1–6 build the term view of logic and
equality (including Bool case analysis, injectivity/surjectivity, `↔`, dependent pairs,
heterogeneous equality and proof irrelevance, and knight/knave-style logic puzzles);
chapter 7 (Nat and induction) introduces tactics where `Nat.rec` terms become
unreadable (`induction`, `simp`, `omega`, `decide`) and deepens them (commutativity,
distributivity, powers, cancellation); chapter 8 then writes the same theorems
as terms and as tactics side by side; chapters 9–10 return to terms (classical logic and
trust, then combined exercises).

## How checking works

`lean/Judge.lean` is one judge used twice: natively in CI (`lean/Main.lean`, JSON lines in/out)
and in the browser. For each answer it requires all of:

1. the trusted statement (from course content, never from the learner) elaborates on its own;
2. the answer parses as **exactly one term**, consuming all input — no commands to break out into;
3. the term elaborates against the statement's type with no errors;
4. Lean's kernel rechecks the finished term — including anything the answer declared on the
   way (`set_option debug.skipKernelTC` cannot smuggle a proof past this);
5. every transitive axiom is on the problem's permitted list (`sorryAx` and native-code
   axioms are never permitted), and chapter method limits (tactics only in chapters 7–8,
   per-problem forbidden constants) hold.

Anything undecidable — timeouts, broken statements, internal errors — is `indeterminate`
(「判定できません」), never a pass.

Only `Init` is imported in the browser, at `level := .exported`, so the download is the
`.olean` / `.ir.sig` / `.ir` files of `Init` packed under `/lean/`. The judge and the part of
Lean it needs are linked statically into one single-threaded WebAssembly module
(`lean/wasm/build.py`, patches in `lean/wasm/patches/`). Because the build uses no threads,
no `SharedArrayBuffer` and no COOP/COEP headers are required; the site runs on any static
host. (The Netlify configuration in this repo keeps it that way.)

## Repository layout

| Path | What |
| --- | --- |
| `apps/web/` | React + TypeScript + Vite app (CodeMirror 6 editor with a plain `<textarea>` alternative) |
| `packages/lean-runtime/` | Package loader (download, SHA-256 verification, unpack into the module's FS) and the Worker adapter |
| `packages/content-schema/` | Course content types |
| `content/` | `course.yaml` plus one folder per problem (`problem.yaml`, `statement.{ja,en}.md`, `hints.{ja,en}.md`) |
| `lean/` | `Judge.lean`, native runner `Main.lean`, and `wasm/` (build script, C entry point, patches) |
| `scripts/` | `build-content` (YAML → JSON), `validate-content` (structure and policy), `cases` (the judge cases), `test-solutions` (runs them in native Lean), `audit-slop` (dead code and unsupported claims) |
| `licenses/` | Third-party licences and NOTICEs (Lean is Apache-2.0) |
| `REVIEW.md` | Code and copy review: what `npm run audit` checks, what was fixed, what is still open |

Adding a problem needs no app code change: YAML/Markdown in `content/`, then
`npm run content:build`. Own code, content and translations are MIT (`LICENSE`).

## Development

```sh
npm ci
npm run content:build      # content/ -> apps/web/src/generated/course.json
npm run content:validate   # structure, translations, prerequisites, policy
npm run audit              # dead code, unused strings, doc claims the code does not keep
npm run dev                # the web app (Lean runtime downloads will fail until packaged)
```

Native judging needs the pinned toolchain (`lean-toolchain`, Lean v4.36.0), e.g. via elan:

```sh
npm run test:solutions     # 840 cases: every solution accepted, every negative refused
```

The browser package (`apps/web/public/lean/`) is built by `lean/wasm/build.py`.
Measured for the current build: 31,373,185 bytes total transfer (29.9 MiB) — the judge module
in three parts of at most ~2 MiB and the `Init` library in four packs of at most ~7 MiB,
every file under Netlify's comfortable size range. Pack files are gzip data under opaque
names (`.pack` / `.wasmpart`), never `*.gz`: some static servers answer `*.gz` requests with
`Content-Encoding: gzip`, and browsers then transparently decompress, which would break the
manifest hash check. It needs Linux with a 32-bit-capable clang and i386
libuv/OpenSSL plus Emscripten 4.0.21 (`EMSCRIPTEN` or `emcc` on `PATH`):

```sh
python3 lean/wasm/build.py            # source → stage0 → runtime → library → module → package
python3 lean/wasm/build.py module package   # incremental rebuilds reuse --work (.lean-wasm/)
```

First full build is slow (the stage0 bootstrap plus ~1,350 modules); CI caches `.lean-wasm/`.

## Deployment (GitHub Actions → Netlify)

- `.github/workflows/ci.yml` — content sync check, validation, native solution tests,
  typecheck and web build on every push/PR.
- `.github/workflows/lean-wasm.yml` — builds the Lean package, uploads it as an artifact.
- `.github/workflows/deploy.yml` — on pushes to `main`: builds the Lean package (reusing the
  cache), builds the site, deploys to Netlify.

One-time setup:

1. Create a Netlify site and note its **site ID**; create a Netlify access token
   (user settings → applications).
2. Add them as repository secrets: `NETLIFY_AUTH_TOKEN`, `NETLIFY_SITE_ID`.
3. Push to `main` (or run the deploy workflow manually).

`netlify.toml` sets immutable caching for the content-hashed `/lean/*` files (the manifest
itself revalidates) plus basic security headers.

## 謝辞

分野選びと学習順序の検討にあたって、以下のリポジトリを参考にしました。問題文・ヒント・解答は本リポジトリで独自に作成しています。

- Reintroduction to Proofs (Emily Riehl): https://github.com/emilyriehl/ReintroductionToProofs
- Natural Number Game (Kevin Buzzard ほか): https://github.com/leanprover-community/nng4
- Logic Game (Trequetrum): https://github.com/trequetrum/lean4game-logic
- Knights and Knaves Game (Jad Abou Hawili): https://github.com/jadabouhawili/knightsandknaves-lean4game
- Robo / Scribble (Marcus Zibrowius ほか): https://github.com/hhu-adam/robo

## Known limits

- Desktop browsers are the target; small screens stack the layout but are not yet
  performance-tested. No all-device support is claimed.
- Single-threaded Wasm: checking is correct but uses one core.
- Accessibility is designed for WCAG 2.2 AA (keyboard-only operation, no Tab trap,
  `aria-live` results, reduced-motion support, font-size control, plain-textarea editor);
  automated checks alone do not prove conformance — manual screen-reader testing is pending.
- The judge proves the *formal* statement; it cannot tell whether the formalisation matches
  the intended informal claim. Chapter 9 is devoted to exactly that gap.
- Download size and startup time are published per build in `/lean/manifest.json`;
  first-transfer size is an effort goal (≤100 MiB), not a guarantee. For the current build
  the transfer is ~30 MiB. Locally the judge booted in about a second after unpacking; your
  device and connection will differ. The native and WebAssembly judges are not compared by
  any workflow: `npm run test:solutions` is the only automated judging, in native Lean, so a
  verdict that differs between the two builds would not be caught here (`REVIEW.md`, P1-3).
- `native_decide` cannot work in the browser build (there is no native-code compiler); in
  Wasm it is rejected, never accepted. The `decide` exercise in chapter 7 must not rely on it.
