#!/usr/bin/env node
/**
 * Structural checks on the course content, beyond what native Lean can see: ids and folders,
 * translations that are complete in both languages, prerequisites without cycles, and policy
 * that cannot silently become laxer (tactics only in chapters 7–8, no `sorryAx`).
 * Solutions and negatives are judged by `scripts/test-solutions.mjs`.
 */
import { loadCourse } from "./build-content.mjs";

const errors = [];
const fail = (where, message) => errors.push(`${where}: ${message}`);

const course = await loadCourse();
const chapterNumbers = new Set();
const chapterByNumber = new Map();

for (const chapter of course.chapters) {
  if (chapterNumbers.has(chapter.number)) fail("course.yaml", `duplicate chapter ${chapter.number}`);
  chapterNumbers.add(chapter.number);
  chapterByNumber.set(chapter.number, chapter);
  for (const lang of ["ja", "en"]) {
    if (!chapter.title?.[lang]?.trim()) fail(`chapter ${chapter.number}`, `title.${lang} is empty`);
    if (!chapter.summary?.[lang]?.trim()) fail(`chapter ${chapter.number}`, `summary.${lang} is empty`);
  }
  for (const pre of chapter.prerequisites ?? []) {
    if (!Number.isInteger(pre) || pre < 1 || pre >= chapter.number) {
      fail(`chapter ${chapter.number}`, `prerequisite ${pre} is not an earlier chapter`);
    }
  }
}
for (let n = 1; n <= Math.max(0, ...chapterNumbers); n += 1) {
  if (!chapterNumbers.has(n)) fail("course.yaml", `chapter ${n} is missing`);
}
// chapter prerequisite cycles (the check above already implies order, kept for clarity)
for (const chapter of course.chapters) {
  const seen = new Set();
  const visit = (n) => {
    if (seen.has(n)) return fail(`chapter ${chapter.number}`, `prerequisite cycle through ${n}`);
    seen.add(n);
    for (const pre of chapterByNumber.get(n)?.prerequisites ?? []) visit(pre);
  };
  visit(chapter.number);
}

const ALLOWED_AXIOMS = new Set(["propext", "Classical.choice", "Quot.sound"]);
const ids = new Set();

for (const problem of course.problems) {
  const where = problem.folder ?? problem.id ?? "problem";
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(problem.id ?? "")) {
    fail(where, `id ${JSON.stringify(problem.id)} is not a kebab-case slug`);
  }
  if (ids.has(problem.id)) fail(where, `duplicate problem id ${problem.id}`);
  ids.add(problem.id);
  const folderName = where.split("/").pop() ?? "";
  if (!/^\d\d-/.test(folderName) || !folderName.endsWith(`-${problem.id}`)) {
    fail(where, `folder must be NN-<id>, and the id suffix must equal "${problem.id}"`);
  }
  if (!chapterByNumber.has(problem.chapter)) fail(where, `unknown chapter ${problem.chapter}`);
  for (const lang of ["ja", "en"]) {
    if (!problem.title?.[lang]?.trim()) fail(where, `title.${lang} is empty`);
    if (!problem.statement?.[lang]?.trim()) fail(where, `statement.${lang} is empty`);
    const hints = problem.hints?.[lang] ?? [];
    if (hints.length !== 3) fail(where, `hints.${lang} has ${hints.length} stages, expected 3`);
    hints.forEach((hint, i) => {
      if (!hint.trim()) fail(where, `hints.${lang}[${i}] is empty`);
    });
  }
  if (!problem.trustedDeclaration?.startsWith("theorem ")) {
    fail(where, "trustedDeclaration must start with `theorem `");
  }
  if (!problem.starter?.trim()) fail(where, "starter is empty");
  if (!Array.isArray(problem.solutions) || problem.solutions.length === 0) {
    fail(where, "solutions is empty");
  }
  const policy = problem.policy ?? {};
  // Tactics live in chapters 7 (Nat/induction) and 8 (the same theorems as terms and tactics).
  // Everywhere else the exercise is solved with proof terms, so `phase` and `allowTactics` must agree.
  if (policy.allowTactics && problem.chapter !== 7 && problem.chapter !== 8) {
    fail(where, "tactics are only allowed in chapters 7 and 8");
  }
  if (policy.allowTactics && policy.phase !== "tactics") {
    fail(where, "allowTactics requires phase: tactics");
  }
  if (!policy.allowTactics && policy.phase === "tactics") {
    fail(where, "phase: tactics requires allowTactics");
  }
  for (const axiom of policy.permittedAxioms ?? []) {
    if (axiom === "sorryAx") fail(where, "sorryAx can never be permitted");
    if (!ALLOWED_AXIOMS.has(axiom)) fail(where, `unknown permitted axiom ${axiom}`);
  }
  for (const negative of problem.negatives ?? []) {
    if (typeof negative.answer !== "string" || typeof negative.expect !== "string") {
      fail(where, "each negative needs answer and expect");
    }
  }
}

for (const problem of course.problems) {
  for (const pre of problem.prerequisites ?? []) {
    if (!ids.has(pre)) fail(problem.folder, `prerequisite ${pre} does not exist`);
    if (pre === problem.id) fail(problem.folder, "a problem cannot require itself");
  }
}
// problem prerequisite cycles
const byId = new Map(course.problems.map((p) => [p.id, p]));
for (const problem of course.problems) {
  const seen = new Set();
  const visit = (id) => {
    if (seen.has(id)) return fail(problem.folder, `prerequisite cycle through ${id}`);
    seen.add(id);
    for (const pre of byId.get(id)?.prerequisites ?? []) visit(pre);
  };
  visit(problem.id);
}

if (errors.length > 0) {
  console.error(`content validation failed (${errors.length}):`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log(
  `content ok: ${course.chapters.length} chapters, ${course.problems.length} problems, ja/en complete`,
);
