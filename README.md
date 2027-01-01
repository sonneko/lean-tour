# lean-tour — proving with Lean in the browser

A static web app for learning to prove mathematical statements: learners write proofs
(as expressions, and from chapter 7 also as steps in a `by` block), and real Lean 4
(parser, elaborator and kernel, compiled to WebAssembly) checks them **in a Web Worker on
their own device**. No proof server, proxy or checking API exists, and proof text never
leaves the browser. Available in Japanese and English.

The course assumes **school mathematics and no programming at all**: every symbol is
introduced where it first appears, and each problem says what the mathematical statement
is before saying how Lean writes it.

Current content: 10 chapters, 134 problems.

1. propositions and proofs (what the screen shows, holes, checking, using a hypothesis);
2. “if … then” as a function;
3. “and” as a pair;
4. “or”, negation and contradiction;
5. “for all” and “there exists”;
6. equality, rewriting and computation;
7. the naturals and mathematical induction (`induction`, `simp`, `omega`), with one problem
   writing the same proof as a `Nat.rec` expression for comparison;
8. the same five theorems written as an expression and with `by`, side by side;
9. proof by contradiction and classical axioms, and how axiom use shows up in the verdict;
10. combined exercises pointing back at the chapter each idea came from.

The path is deliberately expression-first — you can see the object a proof *is* — but no
problem insists on it beyond the one comparison in chapter 7, and the hints always show the
shortest route we know.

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
no `SharedArrayBuffer` and no COOP/COEP headers are required. That is the whole hosting
requirement: a static file server. GitHub Pages, which cannot set response headers at all,
serves the site as it is.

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
npm run test:solutions     # 828 cases: every solution accepted, every negative refused
```

The browser package (`apps/web/public/lean/`) is built by `lean/wasm/build.py`.
Measured for the current build: 31,373,185 bytes total transfer (29.9 MiB) — the judge module
in three parts of at most ~2 MiB and the `Init` library in four packs of at most ~7 MiB, so
every file is far below GitHub Pages' 100 MB per-file limit and the 30 MB total is well
inside its 1 GB site limit. Pack files are gzip data under opaque
names (`.pack` / `.wasmpart`), never `*.gz`: some static servers answer `*.gz` requests with
`Content-Encoding: gzip`, and browsers then transparently decompress, which would break the
manifest hash check. It needs Linux with a 32-bit-capable clang and i386
libuv/OpenSSL plus Emscripten 4.0.21 (`EMSCRIPTEN` or `emcc` on `PATH`):

```sh
python3 lean/wasm/build.py            # source → stage0 → runtime → library → module → package
python3 lean/wasm/build.py module package   # incremental rebuilds reuse --work (.lean-wasm/)
```

First full build is slow (the stage0 bootstrap plus ~1,350 modules); CI caches `.lean-wasm/`.

## Deployment (GitHub Actions → GitHub Pages)

- `.github/workflows/ci.yml` — content sync check, validation, native solution tests,
  typecheck and web build on every push/PR.
- `.github/workflows/lean-wasm.yml` — builds the Lean package, uploads it as an artifact.
- `.github/workflows/deploy.yml` — on pushes to `main`: builds the Lean package (reusing the
  cache), builds the site, publishes `apps/web/dist` to GitHub Pages.

One-time setup: in **Settings → Pages**, set **Source** to *GitHub Actions*. Nothing else:
the deploy uses the workflow's own token, so there are no secrets to add.

A project site is served under `https://<owner>.github.io/<repo>/`, so the workflow builds
with `SITE_BASE=/<repo>/`. The app derives every URL from `import.meta.env.BASE_URL`, and the
Lean package URL is resolved against the page, so this prefix is the only thing that changes
for a custom domain (set the repository variable `SITE_BASE=/`) or a user site.

What GitHub Pages cannot do, and what that costs:

- **No `Cache-Control`.** Pages answers every file with `max-age=600` plus an ETag. The
  content-hashed `/lean/*` files are therefore revalidated (304, no re-download) rather than
  cached for a year. Correct, slightly chattier on repeat visits.
- **No `X-Frame-Options` / `Permissions-Policy` / `nosniff`.** Only `Referrer-Policy` can be
  approximated, with the `<meta name="referrer">` in `index.html`. The app needs none of them
  to work; they were hardening.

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
