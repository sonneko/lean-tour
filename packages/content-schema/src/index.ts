/**
 * The shape of the course content. Problems, translations and prerequisites are data:
 * adding a problem or a chapter needs no application code change.
 * `scripts/build-content.mjs` turns `content/` (YAML + Markdown) into the JSON the app loads and
 * `apps/web/src/App.tsx` casts to `Course`. Nothing checks that cast at run time:
 * `scripts/validate-content.mjs` re-states the rules in plain JavaScript, so a field added here
 * and not there is silently accepted. Keep the two together.
 */

/** A text available in both languages. Items are never mixed in untranslated silently. */
export interface LocalizedText {
  ja: string;
  en: string;
}

export interface Chapter {
  /** Stable numeric order, 1-based. */
  number: number;
  /** Kebab-case directory and URL slug. */
  id: string;
  title: LocalizedText;
  summary: LocalizedText;
  /** Chapter numbers that must be finished reading first. */
  prerequisites: number[];
}

export interface ProblemPolicy {
  /**
   * `terms` for problems solved with a proof term; `tactics` for problems in chapters 7–8,
   * which may use a `by` block (a plain term is still accepted there).
   */
  phase: "terms" | "tactics";
  /** Syntax that must not appear, e.g. `sorry`. Enforced by the judge, reported per problem. */
  forbiddenSyntax: string[];
  /** Constants the exercise is meant to be solved without (reported as a method violation). */
  forbiddenConstants: string[];
  /** Transitive axioms an answer may depend on. Empty for constructive chapters. */
  permittedAxioms: string[];
  /** Whether tactic proofs (`by ...`) are permitted. True only in chapters 7 and 8. */
  allowTactics: boolean;
  /** Lean's `maxHeartbeats`, in thousands as the option counts them. */
  maxHeartbeats: number;
}

export interface Problem {
  /** Stable, never reused. Changing its meaning needs a new id or a migration entry. */
  id: string;
  contentVersion: number;
  chapter: number;
  prerequisites: string[];
  title: LocalizedText;
  /** Concept text shown to the learner. Never used for judging. */
  statement: LocalizedText;
  /** Three hint stages per language, revealed one at a time. Hints never overwrite the editor. */
  hints: { ja: string[]; en: string[] };
  /** The trusted declaration, `theorem name binders : type`, without a body. */
  trustedDeclaration: string;
  starter: string;
  policy: ProblemPolicy;
  /** Accepted answers, verified in native Lean and in the browser build. */
  solutions: string[];
  /** Extra cases for `scripts/test-solutions.mjs`: answers that must not pass. */
  negatives?: { answer: string; expect: string }[];
}

export interface Course {
  schema: 1;
  chapters: Chapter[];
  problems: Problem[];
}
