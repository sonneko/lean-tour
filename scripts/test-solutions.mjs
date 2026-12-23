#!/usr/bin/env node
/**
 * Judge every problem's solutions (must be `accepted`) and negatives (must not pass) with the
 * native build of the judge (`lean/Judge.lean` + `lean/Main.lean`) at the pinned toolchain.
 * CI runs the same cases in the browser build and compares verdicts.
 *
 *   LEAN_BIN=lean node scripts/test-solutions.mjs
 */
import { spawn } from "node:child_process";
import { mkdtemp, cp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCourse } from "./build-content.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const leanBin = process.env.LEAN_BIN ?? "lean";
const TIMEOUT_MS = Number(process.env.TEST_SOLUTIONS_TIMEOUT_MS ?? 300_000);

function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["inherit", "inherit", "inherit"], ...options });
    child.on("error", reject);
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`${command} ${args.join(" ")} exited ${code}`)),
    );
  });
}

async function main() {
  const course = await loadCourse();
  const work = await mkdtemp(join(tmpdir(), "lean-tour-judge-"));
  const cases = [];
  const request = (problem, answer) => ({
    declaration: problem.trustedDeclaration,
    answer,
    permittedAxioms: problem.policy.permittedAxioms ?? [],
    allowTactics: Boolean(problem.policy.allowTactics),
    forbiddenConstants: problem.policy.forbiddenConstants ?? [],
    maxHeartbeats: problem.policy.maxHeartbeats ?? 200000,
  });
  for (const problem of course.problems) {
    const label = problem.id;
    problem.solutions.forEach((answer, i) =>
      cases.push({ label: `${label} solution ${i}`, request: request(problem, answer), expect: "accepted" }),
    );
    const first = problem.solutions[0];
    const generic = [
      ["empty", "", "syntax"],
      ["sorry", "sorry", "incomplete"],
      ["hole", "?_", "incomplete"],
      ["trailing command", `${first}\ntheorem hacked_goal : False := sorry`, "syntax"],
    ];
    if (!problem.policy.allowTactics) {
      generic.push(["by-block", `by exact (${first})`, "method"]);
    }
    for (const [name, answer, expect] of generic) {
      cases.push({ label: `${label} negative ${name}`, request: request(problem, answer), expect });
    }
    for (const negative of problem.negatives ?? []) {
      cases.push({
        label: `${label} negative (custom)`,
        request: request(problem, negative.answer),
        expect: negative.expect,
      });
    }
  }

  console.log(`building the native judge with ${leanBin} ...`);
  await cp(join(root, "lean/Judge.lean"), join(work, "Judge.lean"));
  await cp(join(root, "lean/Main.lean"), join(work, "Main.lean"));
  const env = { ...process.env, LEAN_PATH: work };
  // `findSysroot` looks for the running `lean` on PATH; make an absolute LEAN_BIN work too.
  if (leanBin.includes("/")) {
    const binDir = dirname(leanBin);
    env.PATH = `${binDir}:${env.PATH ?? ""}`;
    const sysroot = dirname(binDir);
    if (!env.LEAN_SYSROOT && existsSync(join(sysroot, "lib", "lean", "Init.olean"))) {
      env.LEAN_SYSROOT = sysroot;
    }
  }
  await run(leanBin, ["-o", join(work, "Judge.olean"), "Judge.lean"], { cwd: work, env });

  console.log(`judging ${cases.length} cases ...`);
  const child = spawn(leanBin, ["--run", "Main.lean"], { cwd: work, env, stdio: ["pipe", "pipe", "inherit"] });
  const stdout = [];
  child.stdout.on("data", (chunk) => stdout.push(chunk));
  const timeout = setTimeout(() => child.kill("SIGKILL"), TIMEOUT_MS);
  child.stdin.end(cases.map((c) => JSON.stringify(c.request)).join("\n") + "\n");
  const code = await new Promise((resolve) => child.on("exit", resolve));
  clearTimeout(timeout);
  await rm(work, { recursive: true, force: true });
  if (code !== 0) {
    console.error(`the native judge exited ${code}`);
    process.exit(1);
  }
  const lines = Buffer.concat(stdout).toString("utf8").split("\n").filter((l) => l.startsWith("{"));
  if (lines.length !== cases.length) {
    console.error(`expected ${cases.length} reports, got ${lines.length}`);
    process.exit(1);
  }
  const failures = [];
  cases.forEach((testCase, i) => {
    let report;
    try {
      report = JSON.parse(lines[i]);
    } catch {
      failures.push(`${testCase.label}: unparsable report`);
      return;
    }
    if (report.verdict !== testCase.expect) {
      const firstDiag = report.diagnostics?.[0];
      failures.push(
        `${testCase.label}: expected ${testCase.expect}, got ${report.verdict}` +
          (firstDiag ? ` (${firstDiag.text.split("\n")[0]})` : "") +
          (report.detail ? ` [${report.detail}]` : ""),
      );
    }
  });
  if (failures.length > 0) {
    console.error(`\n${failures.length} failures:`);
    for (const failure of failures) console.error(`  - ${failure}`);
    process.exit(1);
  }
  console.log(`all ${cases.length} cases judged as expected`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
