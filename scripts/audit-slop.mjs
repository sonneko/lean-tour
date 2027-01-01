#!/usr/bin/env node
/**
 * Lint for the two failure modes a generated repository falls into:
 *
 *   meaningless code  — exports, content fields, UI strings and protocol messages nobody reads,
 *                       lint suppressions for linters that are not installed, artefacts in git.
 *   hollow writing    — numbers and claims in the docs that the code does not back, prose that
 *                       repeats itself, translations that drifted apart.
 *
 * These are the things a compiler and a type checker cannot see, so they need their own gate.
 *
 *   node scripts/audit-slop.mjs            # errors fail, warnings are printed
 *   node scripts/audit-slop.mjs --strict   # warnings fail too
 *   node scripts/audit-slop.mjs --json     # machine-readable
 *
 * A finding a human has judged acceptable is allowed in `scripts/slop-allowlist.json`, with a
 * reason; an entry without a reason is itself an error.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCourse } from "./build-content.mjs";
import { buildCases } from "./cases.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const strict = process.argv.includes("--strict");
const asJson = process.argv.includes("--json");
const findings = [];

const seen = new Set();

/** Record a finding, unless a human has allowed it (with a reason) in `slop-allowlist.json`. */
function report(check, level, where, message, hint = "") {
  if (allowed(check, message)) return;
  const key = `${check}\u0000${where}\u0000${message}`;
  if (seen.has(key)) return;
  seen.add(key);
  findings.push({ check, level, where, message, hint });
}

// -- loading ---------------------------------------------------------------------------------

const read = (path) => readFileSync(join(root, path), "utf8");
const hasFile = (path) => {
  try {
    return statSync(join(root, path)).isFile();
  } catch {
    return false;
  }
};

function filesUnder(dir, extensions, skip = []) {
  const out = [];
  const walk = (current) => {
    for (const name of readdirSync(current)) {
      if (skip.includes(name)) continue;
      const path = join(current, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (extensions.includes(extname(name))) out.push(relative(root, path));
    }
  };
  walk(join(root, dir));
  return out.sort();
}

const allowlist = (() => {
  try {
    return JSON.parse(read("scripts/slop-allowlist.json"));
  } catch {
    return {};
  }
})();

/** An allowance matches by substring of the finding message, and must carry a reason. */
function allowed(check, message) {
  return (allowlist[check] ?? []).some((entry) => message.includes(entry.match) && entry.reason);
}

for (const [check, entries] of Object.entries(allowlist)) {
  if (check.startsWith("_") || !Array.isArray(entries)) continue;
  for (const entry of entries) {
    if (!entry.reason || !entry.reason.trim()) {
      report(
        "allowlist",
        "error",
        "scripts/slop-allowlist.json",
        `an allowance for ${JSON.stringify(entry.match)} has no reason`,
        "Every exception must say why, or the allowlist becomes a silent mute.",
      );
    }
  }
}

const lineOf = (text, index) => text.slice(0, index).split("\n").length;

// -- 1. artefacts and repository hygiene ------------------------------------------------------

const tracked = execFileSync("git", ["ls-files"], { cwd: root, encoding: "utf8" })
  .split("\n")
  .filter(Boolean);

const ARTEFACT = /(^|\/)(__pycache__|node_modules|dist|\.lean-wasm)\/|\.(pyc|pyo|log|DS_Store)$/;
const gitignore = read(".gitignore");
for (const path of tracked) {
  if (!ARTEFACT.test(path)) continue;
  const where = path;
  report(
    "tracked-artefact",
    "error",
    where,
    "a generated file is committed",
    gitignore.includes("__pycache__") ? "git rm --cached it." : "git rm --cached it and add the pattern to .gitignore.",
  );
}
for (const pattern of ["__pycache__/", "*.pyc"]) {
  if (!gitignore.split("\n").some((line) => line.trim() === pattern)) {
    report(
      "gitignore-gap",
      "error",
      ".gitignore",
      `${pattern} is not ignored`,
      "The build script is run with python3; its bytecode cache must never reach the repository.",
    );
  }
}

// -- 2. code nobody runs ----------------------------------------------------------------------

const SELF = "scripts/audit-slop.mjs"; // it names the patterns it hunts, so it must skip itself
const appSources = filesUnder("apps/web/src", [".ts", ".tsx"]);
const packageSources = filesUnder("packages", [".ts"]);
const scriptSources = filesUnder("scripts", [".mjs"]);
const allSources = [...appSources, ...packageSources, ...scriptSources];
const sourceText = Object.fromEntries(allSources.map((path) => [path, read(path)]));
const everything = Object.values(sourceText).join("\n") + read("README.md");

// 2a. i18n keys that nothing looks up
{
  const i18n = read("apps/web/src/i18n.ts");
  const block = i18n.slice(i18n.indexOf("export const STRINGS"), i18n.indexOf("} as const"));
  const keys = [...block.matchAll(/^ {2}([a-zA-Z][A-Za-z0-9]*):/gm)].map((m) => m[1]);
  const lookup = appSources
    .filter((p) => !p.endsWith("i18n.ts"))
    .map((p) => sourceText[p])
    .join("\n");
  const used = new Set(
    (lookup.match(/"[A-Za-z][A-Za-z0-9]*"/g) ?? []).map((quoted) => quoted.slice(1, -1)),
  );
  for (const key of keys) {
    if (!used.has(key)) {
      report(
        "unused-i18n",
        "error",
        "apps/web/src/i18n.ts",
        `\`${key}\` is translated but never displayed`,
        "Every unused key is a feature that was planned and abandoned; delete it or use it.",
      );
    }
  }
}

// 2b. lint suppressions for linters that are not installed
for (const path of allSources.filter((p) => p !== SELF)) {
  const text = sourceText[path];
  for (const match of text.matchAll(/(eslint-disable[a-z-]*|prettier-ignore|stylelint-disable)/g)) {
    const installed = /"(eslint|prettier|stylelint)"/.test(read("package.json") + read("apps/web/package.json"));
    if (!installed) {
      report(
        "stale-lint-directive",
        "error",
        `${path}:${lineOf(text, match.index)}`,
        `\`${match[1]}\` silences a linter this repository does not run`,
        "Either configure the linter (and let it check the whole file) or write a comment that says why.",
      );
    }
  }
}

// 2c. hard-coded Japanese in the UI (i18n exists; use it)
for (const path of appSources) {
  if (path.endsWith("i18n.ts")) continue; // the translation table itself
  const text = sourceText[path];
  const stripped = text
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/[^\n]*/g, "$1");
  for (const match of stripped.matchAll(/[\u3040-\u30ff\u4e00-\u9fff]+/g)) {
    const lineStart = stripped.lastIndexOf("\n", match.index) + 1;
    const lineEnd = stripped.indexOf("\n", match.index);
    const line = stripped.slice(lineStart, lineEnd < 0 ? undefined : lineEnd);
    // `{ ja: "…", en: "…" }` is a translation table, which is where the text belongs.
    if (/\bja:.*\ben:/.test(line)) continue;
    const context = stripped
      .slice(Math.max(0, match.index - 28), match.index + match[0].length + 20)
      .replace(/\s+/g, " ")
      .trim();
    report(
      "hardcoded-ui-string",
      "error",
      `${path}:${lineOf(stripped, match.index)}`,
      `Japanese text outside the translation table: …${context}…`,
      "An English reader sees this string too. Move it to `i18n.ts`.",
    );
  }
}

// 2d. exports of the runtime/schema packages nobody imports
{
  for (const entry of ["packages/lean-runtime/src/index.ts", "packages/content-schema/src/index.ts"]) {
    const text = read(entry);
    const exported = [
      ...text.matchAll(/^ {2}(?:type )?([A-Za-z][A-Za-z0-9]*),$/gm),
      ...text.matchAll(/export (?:type |interface |class |function |const )([A-Za-z][A-Za-z0-9]*)/g),
    ].map((m) => m[1]);
    const consumers = [...appSources, ...scriptSources].map((p) => sourceText[p]).join("\n");
    const unused = [...new Set(exported)].filter(
      (name) => !new RegExp(`\\b${name}\\b`).test(consumers),
    );
    if (unused.length > 0) {
      report(
        "unused-public-export",
        "warn",
        entry,
        `exported but never named by the only consumer: ${unused.join(", ")}`,
        "A smaller public surface is a smaller thing to keep true. Trim it, or say in a comment why it is public.",
      );
    }
  }
}

// 2e. a dead export that will never grow a consumer (scripts are not a library)
for (const path of scriptSources) {
  const text = sourceText[path];
  for (const match of text.matchAll(/^export (?:const|function|async function) ([A-Za-z_][A-Za-z0-9_]*)/gm)) {
    const name = match[1];
    const users = allSources.filter((other) => other !== path && new RegExp(`\\b${name}\\b`).test(sourceText[other]));
    if (users.length === 0) {
      report(
        "unused-script-export",
        "warn",
        `${path}:${lineOf(text, match.index)}`,
        `\`${name}\` is exported but no other file uses it`,
        "Scripts are entry points, not libraries; export only what another file imports.",
      );
    }
  }
}

// 2f. CSS classes nothing applies
{
  const css = read("apps/web/src/index.css");
  const defined = new Set([...css.matchAll(/\.([a-zA-Z][A-Za-z0-9-]*)/g)].map((m) => m[1]));
  const appText = appSources.map((p) => sourceText[p]).join("\n");
  const prefixes = [...appText.matchAll(/`([a-zA-Z][\w -]*)\$\{/g)]
    .map((m) => m[1].trim().split(/\s+/).pop());
  for (const name of defined) {
    if (name.startsWith("cm-")) continue; // CodeMirror's own classes
    if (!appText.includes(name) && !prefixes.some((prefix) => name.startsWith(prefix))) {
      report(
        "unused-css-class",
        "warn",
        "apps/web/src/index.css",
        `.${name} is styled but never applied`,
        "Dead CSS is how layouts drift: delete it or use it.",
      );
    }
  }
}

// 2g. markers that promise work nobody did
for (const path of allSources.filter((p) => p !== SELF)) {
  const text = sourceText[path];
  for (const match of text.matchAll(/\b(TODO|FIXME|XXX|HACK)\b/g)) {
    report(
      "todo-marker",
      "warn",
      `${path}:${lineOf(text, match.index)}`,
      `${match[1]} left in the source`,
      "Turn it into an issue, or do it.",
    );
  }
}

// -- 3. content fields the app never reads ----------------------------------------------------

{
  const schemaText = read("packages/content-schema/src/index.ts");
  const appText = appSources.map((p) => sourceText[p]).join("\n");
  const course = await loadCourse();
  const keys = new Set();
  const walk = (value) => {
    if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") {
      for (const [key, nested] of Object.entries(value)) {
        keys.add(key);
        walk(nested);
      }
    }
  };
  walk(course);
  const repoTools = scriptSources.map((p) => sourceText[p]).join("\n");
  for (const key of keys) {
    if (["ja", "en"].includes(key)) continue;
    const inSchema = new RegExp(`\\b${key}\\b`).test(schemaText);
    const inApp = new RegExp(`\\b${key}\\b`).test(appText);
    const inTools = new RegExp(`\\b${key}\\b`).test(repoTools);
    if (inSchema && !inApp && !inTools) {
      report(
        "unread-content-field",
        "warn",
        "packages/content-schema/src/index.ts",
        `\`${key}\` is declared and shipped to the browser, but nothing reads it at all`,
        "A field with no reader is a comment in YAML clothing: delete it or implement it.",
      );
    } else if (inSchema && !inApp && inTools) {
      report(
        "content-not-shown",
        "warn",
        "packages/content-schema/src/index.ts",
        `\`${key}\` is validated and shipped to the browser, but the app never shows it`,
        "Either the learner is meant to see it, or it belongs in the build, not the bundle.",
      );
    }
    if (!inSchema && !inApp && !inTools) {
      report(
        "unknown-content-field",
        "warn",
        "content/",
        `\`${key}\` appears in the course content but in no schema and no code`,
        "Either the schema is behind the content, or the field is a leftover nothing can enforce.",
      );
    }
  }
}

// -- 4. claims in the docs the code does not keep ---------------------------------------------

const readme = read("README.md");

// 4a. numbers that must equal what the course and the test runner actually produce
{
  const course = await loadCourse();
  const expected = {
    problems: course.problems.length,
    chapters: course.chapters.length,
    "test cases": buildCases(course).length,
  };
  for (const match of readme.matchAll(/(\d+)\s+(chapters|problems|test cases|native test cases)/g)) {
    const unit = match[2].replace("native ", "");
    if (expected[unit] !== undefined && Number(match[1]) !== expected[unit]) {
      report(
        "readme-number",
        "error",
        `README.md:${lineOf(readme, match.index)}`,
        `says ${match[1]} ${match[2]}; the repository produces ${expected[unit]}`,
        "Numbers in prose rot silently. `node scripts/audit-slop.mjs` recomputes them.",
      );
    }
  }
}

// 4b. `npm run <script>` in the docs must exist
{
  const scripts = JSON.parse(read("package.json")).scripts ?? {};
  const docs = [...filesUnder(".", [".md"], [".git", "node_modules"]), "README.md"];
  for (const path of new Set(docs)) {
    const text = read(path);
    for (const match of text.matchAll(/npm run ([a-z][a-z0-9:-]*)/g)) {
      if (!scripts[match[1]]) {
        report(
          "doc-npm-script",
          "error",
          `${path}:${lineOf(text, match.index)}`,
          `\`npm run ${match[1]}\` is documented but not defined in package.json`,
          "",
        );
      }
    }
  }
}

// 4c. sentences that credit CI with a step no workflow runs
{
  const workflows = filesUnder(".github/workflows", [".yml", ".yaml"])
    .map((path) => read(path))
    .join("\n");
  const sources = [readme, ...allSources.map((p) => sourceText[p]), read("lean/Judge.lean"), read("lean/Main.lean")];
  for (const text of sources) {
    for (const match of text.matchAll(/[^\n.]*\bCI\b[^\n.]{0,120}(compar|in the browser build)[^\n.]*/g)) {
      const browserCheck = /wasm|wasm-part|lean-package/.test(workflows) && /test:solutions|node scripts/.test(workflows);
      if (!browserCheck) {
        report(
          "claimed-ci-parity",
          "warn",
          "docs and comments",
          `claims a CI comparison that no workflow performs: ${match[0].trim().slice(0, 110)}`,
          "Either add the step (`scripts/compare-browser-build.mjs`) or write 'checked locally by hand'.",
        );
      }
      break;
    }
  }
}

// 4d. hosting configuration that nothing deploys with, or a deploy with no configuration
{
  const workflows = filesUnder(".github/workflows", [".yml", ".yaml"])
    .map((path) => read(path))
    .join("\n");
  const packageText = read("package.json");
  // Match the deploy itself, not the name of the host: a comment that explains why we left a
  // host is not a deploy to it.
  const hosts = [
    ["netlify.toml", "Netlify", /netlify (?:deploy|build)|netlify-cli|nwtgck\/actions-netlify|netlify\/actions\/deploy/],
    ["vercel.json", "Vercel", /vercel (?:deploy|build|--prod)|amondnet\/vercel-action/],
    ["firebase.json", "Firebase", /firebase (?:deploy|hosting)|FirebaseExtended\/action-hosting-deploy/],
    ["staticwebapp.config.json", "Azure Static Web Apps", /azure\/static-web-apps-deploy/],
  ];
  for (const [file, name, deployPattern] of hosts) {
    const exists = hasFile(file);
    const deploys = deployPattern.test(workflows) || deployPattern.test(packageText);
    if (exists && !deploys) {
      report(
        "unused-hosting-config",
        "error",
        file,
        `${file} configures ${name}, but no workflow or npm script deploys there`,
        "A hosting config nothing deploys with is a claim about deployment that is false: delete it, or restore the deploy step.",
      );
    }
    if (!exists && deploys) {
      report(
        "unused-hosting-config",
        "warn",
        ".github/workflows/",
        `a workflow deploys to ${name} but ${file} is missing`,
        "The deploy will lose whatever that file configured (headers, redirects, rewrites).",
      );
    }
  }
}

// -- 5. prose that says the same thing twice, or says it in only one language ----------------

const course = await loadCourse();
const statementSeen = new Map();
const sentenceHome = new Map();
const HEDGES = [
  /\bIt'?s (?:important|worth) (?:to )?(?:note|noting|remembering)\b/gi,
  /\bIn this (?:chapter|section|problem),? we (?:will|are going to)\b/gi,
  /\bLet'?s (?:take a look|dive|explore|get started)\b/gi,
  /\b(?:delve|leverage|utilize|seamless|comprehensive|robust|pivotal|crucial|vital)\b/gi,
  /\b(?:In summary|To sum up|Overall,|It should be noted)\b/gi,
  /重要なのは/g,
  /覚えておきましょう/g,
  /ここでは.{0,10}について(?:見|学)ていきます/g,
];

for (const problem of course.problems) {
  for (const lang of ["ja", "en"]) {
    const text = problem.statement[lang];
    const key = `${lang}\u0000${text.trim()}`;
    if (statementSeen.has(key)) {
      report(
        "duplicate-statement",
        "error",
        `content/chapters/*/${problem.id}`,
        `${lang} statement is identical to ${statementSeen.get(key)}`,
        "Two problems with one statement is one problem.",
      );
    } else {
      statementSeen.set(key, problem.id);
    }
    const hints = problem.hints[lang] ?? [];
    if (new Set(hints.map((h) => h.trim())).size !== hints.length) {
      report("duplicate-hint", "error", `content/chapters/*/${problem.id}`, `two ${lang} hint stages are identical`, "");
    }
    for (const [where, chunk] of [["statement", text], ...hints.map((h, i) => [`hint ${i + 1}`, h])]) {
      if (/[ \t]+$/m.test(chunk)) {
        report("trailing-whitespace", "error", `content/chapters/*/${problem.id}`, `${lang} ${where} ends a line with whitespace`, "");
      }
      const sentences = chunk.split(/(?<=[。．！？])\s*|(?<=[.!?])\s+/);
      for (const sentence of sentences) {
        const clean = sentence.trim();
        if (clean.length < 18) continue;
        const home = sentenceHome.get(clean) ?? new Set();
        home.add(problem.id);
        sentenceHome.set(clean, home);
      }
    }
    // translation drift: the inline code must name the same things in both languages
    for (const [where, ja, en] of [
      ["statement", problem.statement.ja, problem.statement.en],
      ...hints.map((hint, i) => [`hint ${i + 1}`, hint, problem.hints.en[i] ?? ""]),
    ]) {
      // Only names of Lean declarations: `Classical.em`, `Nat.add_zero`. A bare `P`, `fun` or
      // `≤` differs between languages for innocent reasons.
      const spans = (text) =>
        [...text.matchAll(/`([^`]+)`/g)]
          .flatMap((m) => m[1].match(/[A-Za-z_][A-Za-z0-9_']*\.[A-Za-z][A-Za-z0-9_.']*/g) ?? [])
          .filter((token) => !/^h\./.test(token));
      const left = spans(ja);
      const right = spans(en);
      const onlyLeft = [...new Set(left)].filter((token) => !right.some((other) => other.includes(token)));
      const onlyRight = [...new Set(right)].filter((token) => !left.some((other) => other.includes(token)));
      if (onlyLeft.length || onlyRight.length) {
        report(
          "code-span-parity",
          "warn",
          `content/chapters/*/${problem.id} (${where})`,
          `ja and en cite different code${onlyLeft.length ? ` — only ja: ${JSON.stringify(onlyLeft)}` : ""}${
            onlyRight.length ? ` — only en: ${JSON.stringify(onlyRight)}` : ""
          }`,
          "One of the two languages points the learner at something the other does not mention.",
        );
      }
    }
    // hollow prose
    for (const [where, chunk] of [["statement", text], ...hints.map((h, i) => [`hint ${i + 1}`, h])]) {
      for (const pattern of HEDGES) {
        const hits = [...chunk.matchAll(pattern)].map((m) => m[0]);
        if (hits.length) {
          report(
            "hollow-phrase",
            "warn",
            `content/chapters/*/${problem.id} (${lang} ${where})`,
            `filler phrasing: ${JSON.stringify(hits)}`,
            "Say the fact, not the fact that it is about to be said.",
          );
        }
      }
    }
    // half-width brackets in Japanese prose (they belong to code, not to sentences)
    if (lang === "ja") {
      const prose = text.replace(/`[^`]*`/g, "");
      const halfWidth = prose.match(/[()][^（()）]{1,24}[()]/g);
      if (halfWidth) {
        report(
          "ja-bracket-style",
          "warn",
          `content/chapters/*/${problem.id}`,
          `half-width brackets in Japanese prose: ${JSON.stringify(halfWidth.slice(0, 3))}`,
          "Japanese sentences use 「」 or （）; half-width only inside code spans.",
        );
      }
    }
  }
}

// Markdown the app would show as raw punctuation: `renderLite` handles paragraphs, inline code and
// fenced blocks only, and chapter summaries go through `renderInline`.
for (const chapter of course.chapters) {
  for (const lang of ["ja", "en"]) {
    const text = chapter.summary[lang];
    const raw = text.match(/\*\*|\]\(|[ \t]\n|^\s*[-*+] /);
    if (raw) {
      report(
        "unrenderable-markdown",
        "error",
        `content/course.yaml (chapter ${chapter.number}, ${lang})`,
        `Markdown the app renders literally: ${JSON.stringify(raw[0])}`,
        "Teach `renderLite` the construct, or write it as plain text.",
      );
    }
  }
}

// one sentence repeated across three or more problems is a template, not an explanation
{
  const shared = [...sentenceHome.entries()]
    .filter(([, problems]) => problems.size >= 3)
    .sort((a, b) => b[1].size - a[1].size);
  if (shared.length > 0) {
    const shown = shared.slice(0, 6).map(([sentence, problems]) => `${problems.size}x ${JSON.stringify(sentence.slice(0, 48))}`);
    const rest = shared.length > shown.length ? `, and ${shared.length - shown.length} more` : "";
    report(
      "repeated-sentence",
      "warn",
      "content/",
      `${shared.length} sentences are shared by three or more problems: ${shown.join("; ")}${rest}`,
      "A hint that is true, word for word, of every problem in a run of them teaches the run, not the problem.",
    );
  }
}

// -- output -----------------------------------------------------------------------------------

const errors = findings.filter((f) => f.level === "error");
const warnings = findings.filter((f) => f.level === "warn");
const order = (a, b) => a.check.localeCompare(b.check) || a.where.localeCompare(b.where);

if (asJson) {
  console.log(JSON.stringify({ errors, warnings }, null, 2));
} else {
  let check = "";
  for (const finding of [...errors, ...warnings].sort(order)) {
    if (finding.check !== check) {
      check = finding.check;
      console.log(`\n${check}`);
    }
    console.log(`  ${finding.level === "error" ? "error" : "note "} ${finding.where}: ${finding.message}`);
    if (finding.hint) console.log(`        ${finding.hint}`);
  }
  console.log(
    `\n${errors.length} error(s), ${warnings.length} note(s) — ${course.problems.length} problems, ${buildCases(course).length} judge cases`,
  );
}

process.exit(errors.length > 0 || (strict && warnings.length > 0) ? 1 : 0);
