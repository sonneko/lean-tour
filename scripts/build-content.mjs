#!/usr/bin/env node
/**
 * Turn `content/` (course.yaml + one folder per problem) into the single JSON the app loads:
 * `apps/web/src/generated/course.json`. Run after editing content; CI checks the result is
 * in sync with the sources (`git diff --exit-code`).
 */
import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const contentDir = join(root, "content");

export function splitHints(markdown) {
  return markdown
    .split(/\n---\n/)
    .map((stage) => stage.trim())
    .filter((stage) => stage.length > 0);
}

export async function loadCourse(base = contentDir) {
  const course = parse(await readFile(join(base, "course.yaml"), "utf8"));
  const problems = [];
  const chaptersDir = join(base, "chapters");
  for (const chapterDir of (await readdir(chaptersDir)).sort()) {
    const chapterPath = join(chaptersDir, chapterDir);
    for (const problemDir of (await readdir(chapterPath)).sort()) {
      const dir = join(chapterPath, problemDir);
      const problem = parse(await readFile(join(dir, "problem.yaml"), "utf8"));
      const read = (name) => readFile(join(dir, name), "utf8").then((s) => s.trim());
      problems.push({
        ...problem,
        folder: relative(base, dir),
        statement: {
          ja: await read("statement.ja.md"),
          en: await read("statement.en.md"),
        },
        hints: {
          ja: splitHints(await read("hints.ja.md")),
          en: splitHints(await read("hints.en.md")),
        },
      });
    }
  }
  problems.sort(
    (a, b) => a.chapter - b.chapter || a.folder.localeCompare(b.folder),
  );
  return { schema: 1, chapters: course.chapters, problems };
}

async function main() {
  const course = await loadCourse();
  const out = join(root, "apps/web/src/generated/course.json");
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, JSON.stringify(course, null, 2) + "\n");
  console.log(
    `course.json: ${course.chapters.length} chapters, ${course.problems.length} problems`,
  );
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}

export const paths = { root, contentDir, existsSync };
