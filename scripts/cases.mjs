/**
 * The judge cases for the whole course: every bundled solution (must be `accepted`), the generic
 * negatives every problem gets, and each problem's own `negatives`.
 *
 * One source for two consumers: `scripts/test-solutions.mjs` judges these cases natively, and
 * `scripts/audit-slop.mjs` counts them, so a number in the README cannot drift from reality.
 */

function judgeRequest(problem, answer) {
  return {
    declaration: problem.trustedDeclaration,
    answer,
    permittedAxioms: problem.policy.permittedAxioms ?? [],
    allowTactics: Boolean(problem.policy.allowTactics),
    forbiddenConstants: problem.policy.forbiddenConstants ?? [],
    maxHeartbeats: problem.policy.maxHeartbeats ?? 200000,
  };
}

/** Answers that must not pass, whatever the problem. See `lean/Judge.lean` for the verdicts. */
function genericNegatives(problem) {
  const first = problem.solutions[0];
  const cases = [
    ["empty", "", "syntax"],
    ["sorry", "sorry", "incomplete"],
    ["hole", "?_", "incomplete"],
    ["trailing command", `${first}\ntheorem hacked_goal : False := sorry`, "syntax"],
  ];
  if (!problem.policy.allowTactics) {
    cases.push(["by-block", `by exact (${first})`, "method"]);
  }
  return cases;
}

export function buildCases(course) {
  const cases = [];
  for (const problem of course.problems) {
    problem.solutions.forEach((answer, i) =>
      cases.push({
        label: `${problem.id} solution ${i}`,
        request: judgeRequest(problem, answer),
        expect: "accepted",
      }),
    );
    for (const [name, answer, expect] of genericNegatives(problem)) {
      cases.push({
        label: `${problem.id} negative ${name}`,
        request: judgeRequest(problem, answer),
        expect,
      });
    }
    for (const negative of problem.negatives ?? []) {
      cases.push({
        label: `${problem.id} negative (custom)`,
        request: judgeRequest(problem, negative.answer),
        expect: negative.expect,
      });
    }
  }
  return cases;
}
