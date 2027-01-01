import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import type { Course, Problem } from "@lean-tour/content-schema";
import {
  createLeanAdapter,
  formatBytes,
  type FailureKind,
  type Report,
  type RuntimeState,
  type Verdict,
} from "@lean-tour/lean-runtime";
import courseJson from "./generated/course.json";
import { Editor, type EditorHandle } from "./components/Editor";
import { t, type Lang, type StringKey } from "./i18n";
import {
  fromExportFile,
  loadProgress,
  loadSettings,
  saveProgress,
  saveSettings,
  toExportFile,
  type ProblemProgress,
  type Settings,
} from "./lib/store";

const course = courseJson as unknown as Course;
const PROBLEMS: Problem[] = course.problems;
const CHECK_TIMEOUT_MS = 45_000;

const VERDICT_KEY: Record<Verdict, StringKey> = {
  accepted: "verdictAccepted",
  method: "verdictMethod",
  axioms: "verdictAxioms",
  incomplete: "verdictIncomplete",
  rejected: "verdictRejected",
  syntax: "verdictSyntax",
  indeterminate: "verdictIndeterminate",
};

const VERDICT_ICON: Record<Verdict, string> = {
  accepted: "✓",
  method: "≠",
  axioms: "≠",
  incomplete: "…",
  rejected: "✗",
  syntax: "✗",
  indeterminate: "?",
};

const FAILURE_KEY: Record<FailureKind, StringKey> = {
  network: "failNetwork",
  manifest: "failManifest",
  integrity: "failIntegrity",
  startup: "failStartup",
  memory: "failMemory",
  cache: "failCache",
};

const PALETTE = ["fun", "=>", "→", "∧", "∨", "¬", "∀", "∃", "(", ")", "⟨⟩", "_", "?_"];

const GLOSSARY: { term: Record<Lang, string>; ja: string; en: string }[] = [
  { term: { ja: "命題", en: "Proposition" }, ja: "真か偽かが決まる主張。証明は命題の証明として型チェックされます。", en: "A claim that is true or false. A proof is type-checked against it." },
  { term: { ja: "型", en: "Type" }, ja: "値の分類。証明もひとつの値なので型を持ちます。", en: "The classification of a value. Proofs are values too, so they have types." },
  { term: { ja: "証明", en: "Proof" }, ja: "命題が成り立つことを示す値。ステップの列である必要はありません。", en: "A value showing a proposition holds. It need not be a list of steps." },
  { term: { ja: "関数", en: "Function" }, ja: "値を受け取って値を返すもの。`P → Q` の証明は関数の形をしています。", en: "Something taking a value and returning one. A proof of `P → Q` is a function." },
  { term: { ja: "含意", en: "Implication" }, ja: "`P → Q`。P の証明を渡すと Q の証明が返ってくる、という約束です。", en: "`P → Q`: give it a proof of P, get a proof of Q back." },
  { term: { ja: "連言", en: "Conjunction" }, ja: "`P ∧ Q` は「P かつ Q」。証明は2つの証明のペアです。", en: '`P ∧ Q` means both P and Q; its proof is a pair of proofs.'  },
  { term: { ja: "公理", en: "Axiom" }, ja: "証明なしに認められた命題。このコースでは、許可された公理だけに依存できます。", en: "A proposition accepted without proof. Here, answers may depend only on permitted axioms." },
  { term: { ja: "仮定", en: "Hypothesis" }, ja: "証明の途中で「これが成り立つとしてよい」と置くもの。証明の材料です。", en: "Something assumed along the way; the material proofs are built from." },
];

interface CheckResult {
  problemId: string;
  revision: number;
  report: Report;
}

function renderInline(text: string): ReactNode[] {
  return text.split(/(`[^`]*`)/g).map((part, i) =>
    part.startsWith("`") && part.endsWith("`") ? (
      <code key={i}>{part.slice(1, -1)}</code>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

/** Just enough Markdown for the concept texts: fenced code, paragraphs, inline code. */
function renderLite(markdown: string): ReactNode {
  const blocks: ReactNode[] = [];
  const chunks = markdown.split(/```(?:lean)?\n|```/);
  chunks.forEach((chunk, ci) => {
    if (ci % 2 === 1) {
      blocks.push(
        <pre key={ci} className="codeblock">
          <code>{chunk.replace(/\n$/, "")}</code>
        </pre>,
      );
      return;
    }
    for (const paragraph of chunk.split(/\n{2,}/)) {
      const text = paragraph.trim();
      if (text) blocks.push(<p key={`${ci}-${blocks.length}`}>{renderInline(text)}</p>);
    }
  });
  return <>{blocks}</>;
}

export function App() {
  const [lang, setLang] = useState<Lang>("ja");
  const [fontScale, setFontScale] = useState(1);
  const [editorMode, setEditorMode] = useState<"rich" | "plain">("rich");
  const [autoCheck, setAutoCheck] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const [view, setView] = useState<"map" | "problem">("problem");
  const [currentId, setCurrentId] = useState(PROBLEMS[0]?.id ?? "");
  const [progress, setProgress] = useState<Record<string, ProblemProgress>>({});
  const [draft, setDraft] = useState(PROBLEMS[0]?.starter ?? "");
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<CheckResult | undefined>(undefined);
  const [checking, setChecking] = useState(false);
  const [composing, setComposing] = useState(false);
  const [hintsViewed, setHintsViewed] = useState(0);
  const [answerViewed, setAnswerViewed] = useState(false);
  const [showAnswerConfirm, setShowAnswerConfirm] = useState(false);
  const [runtime, setRuntime] = useState<RuntimeState>({ phase: "idle", received: 0, total: 0 });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [stacked, setStacked] = useState(false);
  const [splitPct, setSplitPct] = useState(42);
  const [importNote, setImportNote] = useState<string | undefined>(undefined);
  const [envCopied, setEnvCopied] = useState(false);
  const [savedAt, setSavedAt] = useState<number | undefined>(undefined);

  const adapterRef = useRef<ReturnType<typeof createLeanAdapter> | undefined>(undefined);
  if (!adapterRef.current)
      // Relative to the page, so a site served under a sub-path (GitHub Pages) finds its own
      // package. `BASE_URL` always ends with a slash.
      adapterRef.current = createLeanAdapter(`${import.meta.env.BASE_URL}lean/manifest.json`);
  const adapter = adapterRef.current;

  const editorRef = useRef<EditorHandle>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const revisionRef = useRef(0);
  const currentIdRef = useRef(currentId);
  const draftRef = useRef(draft);
  const checkSeqRef = useRef(0);
  const lastAutoRef = useRef("");

  const problem = useMemo(
    () => PROBLEMS.find((p) => p.id === currentId) ?? PROBLEMS[0],
    [currentId],
  );
  const problemIndex = problem ? PROBLEMS.indexOf(problem) : -1;
  const chapter = problem ? course.chapters.find((c) => c.number === problem.chapter) : undefined;

  const isCompleted = useCallback(
    (p: Problem) => {
      const entry = progress[p.id];
      return (
        entry?.verdict === "accepted" &&
        entry.contentVersion === p.contentVersion &&
        entry.checkedAnswer === entry.draft
      );
    },
    [progress],
  );

  // ---- load persisted state -------------------------------------------------
  useEffect(() => {
    let alive = true;
    void (async () => {
      const [savedProgress, savedSettings] = await Promise.all([loadProgress(), loadSettings()]);
      if (!alive) return;
      setProgress(savedProgress);
      if (savedSettings) {
        setLang(savedSettings.lang ?? "ja");
        setFontScale(savedSettings.fontScale ?? 1);
        setEditorMode(savedSettings.editorMode ?? "rich");
        setAutoCheck(savedSettings.autoCheck ?? false);
        if (savedSettings.lastProblemId && PROBLEMS.some((p) => p.id === savedSettings.lastProblemId)) {
          setCurrentId(savedSettings.lastProblemId);
        }
      }
      setHydrated(true);
    })();
    return () => {
      alive = false;
    };
  }, []);

  // Sync refs used by the stable check callback.
  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);
  useEffect(() => {
    currentIdRef.current = currentId;
  }, [currentId]);

  // Initialise the problem view once hydration picks the starting problem.
  const initialisedForRef = useRef("");
  useEffect(() => {
    if (!hydrated || !problem || initialisedForRef.current === currentId) return;
    initialisedForRef.current = currentId;
    const entry = progress[currentId];
    setDraft(entry?.draft ?? problem.starter);
    setHintsViewed(entry?.hintsViewed ?? 0);
    setAnswerViewed(entry?.answerViewed ?? false);
    setResult(undefined);
    setShowAnswerConfirm(false);
    revisionRef.current += 1;
    setRevision(revisionRef.current);
    // Keyed on the problem only: `progress` and `problem` are read from the render that switched
    // it, and re-running on every progress write would overwrite the draft being typed.
  }, [hydrated, currentId]);

  // ---- runtime --------------------------------------------------------------
  useEffect(() => {
    const off = adapter.onState(setRuntime);
    adapter.prepare();
    return off;
  }, [adapter]);

  const langRef = useRef(lang);
  useEffect(() => {
    langRef.current = lang;
    // `index.html` hard-codes `lang="ja"` so the first paint has an answer; after that the
    // attribute has to follow the switch — screen readers and spell-checking read it, not React.
    document.documentElement.lang = lang;
  }, [lang]);

  const runCheck = useCallback(() => {
    const current = PROBLEMS.find((p) => p.id === currentIdRef.current);
    if (!current || adapter.state.phase !== "ready") return;
    const seq = ++checkSeqRef.current;
    const requestRevision = revisionRef.current;
    const problemId = current.id;
    const answer = draftRef.current;
    setChecking(true);
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("timeout")), CHECK_TIMEOUT_MS),
    );
    void Promise.race([
      adapter.check({
        declaration: current.trustedDeclaration,
        answer,
        permittedAxioms: current.policy.permittedAxioms ?? [],
        allowTactics: current.policy.allowTactics ?? false,
        forbiddenConstants: current.policy.forbiddenConstants ?? [],
        maxHeartbeats: current.policy.maxHeartbeats ?? 200000,
      }),
      timeout,
    ])
      .then((report) => {
        if (checkSeqRef.current !== seq) return;
        setResult({ problemId, revision: requestRevision, report });
        if (requestRevision === revisionRef.current) {
          setProgress((prev) => ({
            ...prev,
            [problemId]: {
              ...prev[problemId],
              draft: answer,
              verdict: report.verdict,
              checkedAnswer: answer,
              contentVersion: current.contentVersion,
              hintsViewed: prev[problemId]?.hintsViewed ?? 0,
              answerViewed: prev[problemId]?.answerViewed ?? false,
              updatedAt: Date.now(),
            },
          }));
        }
      })
      .catch(() => {
        if (checkSeqRef.current !== seq) return;
        adapter.restart();
        setResult({
          problemId,
          revision: requestRevision,
          report: {
            verdict: "indeterminate",
            diagnostics: [],
            holes: [],
            axioms: [],
            disallowedAxioms: [],
            method: [],
            detail: t(langRef.current, "timeoutMsg"),
          },
        });
      })
      .finally(() => {
        if (checkSeqRef.current === seq) setChecking(false);
      });
  }, [adapter]);

  // ---- persistence ----------------------------------------------------------
  useEffect(() => {
    if (!hydrated || !problem) return;
    const handle = setTimeout(() => {
      void saveProgress(progress).then(() => setSavedAt(Date.now()));
    }, 350);
    return () => clearTimeout(handle);
  }, [progress, hydrated, problem]);

  useEffect(() => {
    if (!hydrated || !problem) return;
    const entry = progress[problem.id];
    const next: ProblemProgress = {
      draft,
      verdict: entry?.verdict,
      checkedAnswer: entry?.checkedAnswer,
      contentVersion: entry?.contentVersion,
      hintsViewed,
      answerViewed,
      updatedAt: Date.now(),
    };
    setProgress((prev) => {
      const current = prev[problem.id];
      if (
        current?.draft === next.draft &&
        current?.hintsViewed === next.hintsViewed &&
        current?.answerViewed === next.answerViewed
      ) {
        return prev;
      }
      return { ...prev, [problem.id]: next };
    });
  }, [draft, hintsViewed, answerViewed, hydrated, problem, progress]);

  useEffect(() => {
    if (!hydrated) return;
    const settings: Settings = {
      lang,
      fontScale,
      editorMode,
      autoCheck,
      lastProblemId: currentId,
    };
    void saveSettings(settings);
  }, [lang, fontScale, editorMode, autoCheck, currentId, hydrated]);

  // ---- auto-check (debounced, never during IME composition) -----------------
  useEffect(() => {
    if (!autoCheck || runtime.phase !== "ready" || composing || checking) return;
    if (!draft.trim() || draft === lastAutoRef.current) return;
    const handle = setTimeout(() => {
      lastAutoRef.current = draftRef.current;
      runCheck();
    }, 900);
    return () => clearTimeout(handle);
  }, [autoCheck, runtime.phase, composing, checking, draft, runCheck]);

  // ---- actions ---------------------------------------------------------------
  const selectProblem = useCallback(
    (id: string) => {
      const next = PROBLEMS.find((p) => p.id === id);
      if (!next) return;
      setCurrentId(id);
      setView("problem");
      initialisedForRef.current = "";
      setDraft(progress[id]?.draft ?? next.starter);
      draftRef.current = progress[id]?.draft ?? next.starter;
      setHintsViewed(progress[id]?.hintsViewed ?? 0);
      setAnswerViewed(progress[id]?.answerViewed ?? false);
      setResult(undefined);
      setShowAnswerConfirm(false);
      lastAutoRef.current = "";
      revisionRef.current += 1;
      setRevision(revisionRef.current);
      initialisedForRef.current = id;
    },
    [progress],
  );

  const handleEdit = useCallback((value: string) => {
    setDraft(value);
    draftRef.current = value;
    revisionRef.current += 1;
    setRevision(revisionRef.current);
  }, []);

  const stepProblem = useCallback(
    (delta: number) => {
      const target = PROBLEMS[problemIndex + delta];
      if (target) selectProblem(target.id);
    },
    [problemIndex, selectProblem],
  );

  const revealAnswer = () => {
    if (!problem) return;
    const solution = problem.solutions[0] ?? "";
    setShowAnswerConfirm(false);
    setAnswerViewed(true);
    handleEdit(solution);
    editorRef.current?.focus();
  };

  const exportProgress = () => {
    const blob = new Blob([JSON.stringify(toExportFile(progress), null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "proof-from-terms-progress.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const importProgress = async (file: File) => {
    try {
      const parsed = fromExportFile(JSON.parse(await file.text()));
      setProgress((prev) => ({ ...prev, ...parsed }));
      setImportNote(t(lang, "imported"));
    } catch {
      setImportNote(t(lang, "importFailed"));
    }
  };

  const copyEnvInfo = async () => {
    const manifest = runtime.manifest;
    const text = [
      "lean-tour — environment info",
      `Lean: ${manifest?.lean.version ?? "?"} (${manifest?.lean.commit.slice(0, 12) ?? "?"})`,
      `Emscripten: ${manifest?.emscripten ?? "?"}`,
      `Runtime phase: ${runtime.phase}`,
      `User agent: ${navigator.userAgent}`,
      `Date: ${new Date().toISOString()}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setEnvCopied(true);
      setTimeout(() => setEnvCopied(false), 2000);
    } catch {
      // clipboard unavailable; nothing else to do
    }
  };

  const onDividerPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    const grid = gridRef.current;
    if (!grid) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const move = (e: PointerEvent) => {
      const rect = grid.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPct(Math.min(75, Math.max(25, pct)));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const resultIsStale =
    result !== undefined &&
    (result.problemId !== problem?.id || result.revision !== revision);

  const chapterProblems = problem
    ? PROBLEMS.filter((p) => p.chapter === problem.chapter)
    : [];
  const chapterDone = chapterProblems.filter(isCompleted).length;

  const failureText = runtime.failure
    ? `${t(lang, FAILURE_KEY[runtime.failure.kind])} (${runtime.failure.message})`
    : undefined;

  if (!problem) {
    return <main className="app"><p>{t(lang, "noProblems")}</p></main>;
  }

  const hints = problem.hints[lang];

  return (
    <div
      className="app"
      style={{ "--fs": `${fontScale * 16}px` } as CSSProperties}
    >
      <a className="skip-link" href="#main">
        {t(lang, "skipToContent")}
      </a>
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">∝</span>
          <div>
            <h1>{t(lang, "appTitle")}</h1>
            <p className="tagline">{t(lang, "tagline")}</p>
          </div>
        </div>
        <nav className="header-nav" aria-label={t(lang, "mainNav")}>
          <button type="button" className={view === "map" ? "nav-active" : ""} onClick={() => setView("map")}>
            {t(lang, "learningMap")}
          </button>
          <button type="button" onClick={() => setGlossaryOpen(true)}>
            {t(lang, "glossary")}
          </button>
          <button type="button" aria-expanded={settingsOpen} onClick={() => setSettingsOpen((v) => !v)}>
            {t(lang, "settings")}
          </button>
          <div className="lang-toggle" role="group" aria-label={t(lang, "languageGroup")}>
            <button type="button" aria-pressed={lang === "ja"} onClick={() => setLang("ja")}>日本語</button>
            <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>English</button>
          </div>
        </nav>
      </header>

      {settingsOpen && (
        <section className="settings-panel" aria-label={t(lang, "settings")}>
          <label>
            {t(lang, "fontSize")}: {Math.round(fontScale * 100)}%
            <input
              type="range"
              min={0.85}
              max={1.5}
              step={0.05}
              value={fontScale}
              onChange={(e) => setFontScale(Number(e.target.value))}
            />
          </label>
          <label>
            {t(lang, "editorMode")}
            <select
              value={editorMode}
              onChange={(e) => setEditorMode(e.target.value as "rich" | "plain")}
            >
              <option value="rich">{t(lang, "editorRich")}</option>
              <option value="plain">{t(lang, "editorPlain")}</option>
            </select>
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={autoCheck}
              onChange={(e) => setAutoCheck(e.target.checked)}
            />
            {t(lang, "autoCheck")}
          </label>
          <button type="button" onClick={exportProgress}>{t(lang, "exportProgress")}</button>
          <label className="file-button">
            {t(lang, "importProgress")}
            <input
              type="file"
              accept="application/json"
              className="visually-hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void importProgress(file);
                e.target.value = "";
              }}
            />
          </label>
          {importNote && <span role="status">{importNote}</span>}
          <button type="button" onClick={() => setSettingsOpen(false)}>{t(lang, "close")}</button>
        </section>
      )}

      <main id="main" tabIndex={-1}>
        {view === "map" ? (
          <section className="learning-map" aria-label={t(lang, "learningMap")}>
            <h2>{t(lang, "learningMap")}</h2>
            {course.chapters.map((c) => {
              const inChapter = PROBLEMS.filter((p) => p.chapter === c.number);
              const done = inChapter.filter(isCompleted).length;
              return (
                <article key={c.number} className="chapter-card">
                  <h3>
                    {c.number}. {c.title[lang]}
                    {inChapter.length > 0 && (
                      <span className="chapter-count">
                        {" "}· {done}/{inChapter.length} {t(lang, "completed")}
                      </span>
                    )}
                  </h3>
                  <p>{renderInline(c.summary[lang])}</p>
                  {inChapter.length === 0 ? (
                    <p className="muted">{t(lang, "comingSoon")}</p>
                  ) : (
                    <ol className="problem-list">
                      {inChapter.map((p) => (
                        <li key={p.id}>
                          <button
                            type="button"
                            className={isCompleted(p) ? "problem-done" : ""}
                            aria-current={p.id === currentId ? "true" : undefined}
                            onClick={() => selectProblem(p.id)}
                          >
                            {isCompleted(p) ? "✓ " : ""}
                            {p.title[lang]}
                          </button>
                        </li>
                      ))}
                    </ol>
                  )}
                </article>
              );
            })}
            <p className="muted">{t(lang, "oldVersionNote")}</p>
          </section>
        ) : (
          <>
            <div className="problem-toolbar">
              <button type="button" onClick={() => setView("map")}>{t(lang, "learningMap")}</button>
              <span className="crumb">
                {chapter?.number}. {chapter?.title[lang]} · {problem.title[lang]}
              </span>
              <span className="muted" aria-label={t(lang, "chapterProgress")}>
                {chapterDone}/{chapterProblems.length} {t(lang, "completed")}
              </span>
              <span className="spacer" />
              <button type="button" disabled={problemIndex <= 0} onClick={() => stepProblem(-1)}>
                ← {t(lang, "prev")}
              </button>
              <button
                type="button"
                disabled={problemIndex >= PROBLEMS.length - 1}
                onClick={() => stepProblem(1)}
              >
                {t(lang, "next")} →
              </button>
            </div>

            {runtime.phase !== "ready" && (
              <section className="runtime-card" aria-label={t(lang, "runtimeTitle")}>
                <h2>{t(lang, "runtimeTitle")}</h2>
                {runtime.phase === "idle" && <p>{t(lang, "runtimeIdle")}</p>}
                {runtime.phase === "manifest" && runtime.manifest && (
                  <>
                    <p>
                      {t(lang, "runtimeSized")}: {formatBytes(runtime.manifest.transferBytes)} ·
                      Lean {runtime.manifest.lean.version}
                    </p>
                    <p className="muted">{t(lang, "runtimeMetered")}</p>
                    <button type="button" className="primary" onClick={() => adapter.begin()}>
                      {t(lang, "downloadAndStart")}
                    </button>
                  </>
                )}
                {(runtime.phase === "downloading" || runtime.phase === "starting") && (
                  <>
                    <p>
                      {runtime.phase === "starting"
                        ? t(lang, "starting")
                        : `${t(lang, "downloading")}: ${formatBytes(runtime.received)} / ${formatBytes(runtime.total)}`}
                    </p>
                    <progress
                      value={runtime.received}
                      max={runtime.total || 1}
                      aria-label={t(lang, "downloading")}
                    />
                  </>
                )}
                {runtime.phase === "failed" && (
                  <>
                    <p role="alert">
                      {t(lang, "failed")}: {failureText}
                    </p>
                    <div className="button-row">
                      <button type="button" className="primary" onClick={() => adapter.restart()}>
                        {t(lang, "retry")}
                      </button>
                      <button type="button" onClick={() => void adapter.clearCache()}>
                        {t(lang, "clearCache")}
                      </button>
                      <button type="button" onClick={() => void copyEnvInfo()}>
                        {envCopied ? t(lang, "copied") : t(lang, "copyEnv")}
                      </button>
                    </div>
                  </>
                )}
                <p className="muted small">{t(lang, "checkInBrowser")}</p>
              </section>
            )}

            <div
              ref={gridRef}
              className={`problem-grid ${stacked ? "stacked" : ""}`}
              style={
                stacked
                  ? undefined
                  : { gridTemplateColumns: `${splitPct}% 10px minmax(0, 1fr)` }
              }
            >
              <div className="col-left">
                <section aria-labelledby="concept-heading">
                  <h2 id="concept-heading">{t(lang, "concepts")}</h2>
                  <div className="statement">{renderLite(problem.statement[lang])}</div>
                </section>
                <section aria-labelledby="theorem-heading">
                  <h3 id="theorem-heading">{t(lang, "theorem")}</h3>
                  <pre className="codeblock theorem">
                    <code>{problem.trustedDeclaration} :=</code>
                  </pre>
                </section>
              </div>

              {!stacked && (
                <div
                  className="divider"
                  role="separator"
                  aria-orientation="vertical"
                  aria-label={t(lang, "splitter")}
                  aria-valuenow={Math.round(splitPct)}
                  aria-valuemin={25}
                  aria-valuemax={75}
                  tabIndex={0}
                  onPointerDown={onDividerPointer}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowLeft") setSplitPct((v) => Math.max(25, v - 2));
                    if (e.key === "ArrowRight") setSplitPct((v) => Math.min(75, v + 2));
                  }}
                />
              )}

              <div className="col-right">
                <div className="editor-head">
                  <label id="editor-label" htmlFor={editorMode === "plain" ? "proof-textarea" : undefined}>
                    {t(lang, "editorLabel")}
                  </label>
                  <span className="muted small" role="status">
                    {savedAt ? `${t(lang, "saved")} ${new Date(savedAt).toLocaleTimeString()}` : ""}
                  </span>
                  <button
                    type="button"
                    className="small-button"
                    aria-pressed={stacked}
                    onClick={() => setStacked((v) => !v)}
                  >
                    {stacked ? t(lang, "twoColumns") : t(lang, "oneColumn")}
                  </button>
                </div>
                <Editor
                  ref={editorRef}
                  value={draft}
                  onChange={handleEdit}
                  onCheck={runCheck}
                  onComposingChange={setComposing}
                  mode={editorMode}
                  fontScale={fontScale}
                  labelId="editor-label"
                  ariaLabel={t(lang, "editorLabel")}
                />
                <div className="palette" role="group" aria-label={t(lang, "symbols")}>
                  <span className="muted">{t(lang, "symbols")}:</span>
                  {PALETTE.map((symbol) => (
                    <button
                      key={symbol}
                      type="button"
                      className="symbol-button"
                      onClick={() => editorRef.current?.insertText(symbol)}
                    >
                      {symbol}
                    </button>
                  ))}
                </div>
                <div className="button-row">
                  <button
                    type="button"
                    className="primary"
                    disabled={checking || runtime.phase !== "ready"}
                    onClick={runCheck}
                  >
                    {checking ? t(lang, "checking") : t(lang, "check")}
                  </button>
                  <span className="muted small">{t(lang, "checkHint")}</span>
                  <span className="spacer" />
                  {showAnswerConfirm ? (
                    <>
                      <span className="muted small">{t(lang, "answerNote")}</span>
                      <button type="button" onClick={revealAnswer}>{t(lang, "showAnswer")}</button>
                      <button type="button" onClick={() => setShowAnswerConfirm(false)}>
                        {t(lang, "hideAnswer")}
                      </button>
                    </>
                  ) : (
                    <button type="button" onClick={() => setShowAnswerConfirm(true)}>
                      {t(lang, "showAnswer")}
                    </button>
                  )}
                </div>

                <div aria-live="polite" aria-atomic="false">
                  {result && (
                    <section
                      className={`result result-${result.report.verdict}`}
                      aria-label={t(lang, "result")}
                    >
                      <p className="verdict">
                        <span className="verdict-icon" aria-hidden="true">
                          {VERDICT_ICON[result.report.verdict]}
                        </span>{" "}
                        {t(lang, VERDICT_KEY[result.report.verdict])}
                        {resultIsStale && (
                          <span className="muted"> ({t(lang, "staleHint")})</span>
                        )}
                      </p>
                      {resultIsStale && <p className="muted">{t(lang, "previousResult")}</p>}
                      {result.report.detail && <p className="muted">{result.report.detail}</p>}
                      {result.report.method.length > 0 && (
                        <>
                          <p>
                            {t(lang, "methodUsed")}:{" "}
                            <code>
                              {result.report.method
                                .map((m) => (m === "tactics" ? t(lang, "methodTactics") : m))
                                .join(", ")}
                            </code>
                          </p>
                          <p className="muted small">
                            {result.report.method.includes("tactics")
                              ? t(lang, "methodTacticsHint")
                              : t(lang, "methodForbiddenHint")}
                          </p>
                        </>
                      )}
                      {result.report.disallowedAxioms.length > 0 && (
                        <p>
                          {t(lang, "disallowed")}:{" "}
                          <code>{result.report.disallowedAxioms.join(", ")}</code>
                        </p>
                      )}
                      {result.report.axioms.length > 0 && (
                        <p className="muted small">
                          {t(lang, "axiomsUsed")}: {result.report.axioms.join(", ")}
                        </p>
                      )}
                      {result.report.diagnostics.length > 0 && (
                        <>
                          <h4>{t(lang, "diagnostics")}</h4>
                          <ul className="diagnostics">
                            {result.report.diagnostics.map((d, i) => (
                              <li key={i}>
                                <span className="diag-pos">
                                  {d.span.line}:{d.span.column}
                                </span>{" "}
                                <span className="diag-text">{d.text}</span>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                      {result.report.holes.length > 0 && (
                        <>
                          <h4>{t(lang, "goals")}</h4>
                          {result.report.holes.map((h, i) => (
                            <pre key={i} className="codeblock goal">
                              <code>{h.goal}</code>
                            </pre>
                          ))}
                        </>
                      )}
                    </section>
                  )}
                </div>

                <section aria-labelledby="hints-heading" className="hints">
                  <h3 id="hints-heading">{t(lang, "hint")}</h3>
                  {hints.slice(0, hintsViewed).map((hint, i) => (
                    <div key={i} className="hint-stage">
                      <span className="hint-number">{i + 1}</span>
                      <div>{renderLite(hint)}</div>
                    </div>
                  ))}
                  {hintsViewed < hints.length ? (
                    <button
                      type="button"
                      onClick={() => setHintsViewed((v) => Math.min(hints.length, v + 1))}
                    >
                      {hintsViewed === 0 ? t(lang, "hint") : t(lang, "nextHint")}
                    </button>
                  ) : (
                    <p className="muted">{t(lang, "hintsDone")}</p>
                  )}
                  {answerViewed && <p className="muted small">{t(lang, "answerNote")}</p>}
                </section>
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="app-footer">
        <p className="muted small">{t(lang, "checkInBrowser")}</p>
        <p className="muted small">
          {runtime.manifest
            ? `Lean ${runtime.manifest.lean.version} · ${t(lang, "ready")}: ${runtime.phase === "ready" ? "✓" : "…"}`
            : runtime.phase}
        </p>
      </footer>

      {glossaryOpen && (
        <div className="modal-backdrop" onClick={() => setGlossaryOpen(false)}>
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-label={t(lang, "glossary")}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-head">
              <h2>{t(lang, "glossary")}</h2>
              <button type="button" autoFocus onClick={() => setGlossaryOpen(false)}>
                {t(lang, "close")}
              </button>
            </div>
            <dl>
              {GLOSSARY.map((entry) => (
                <div key={entry.term.en} className="glossary-entry">
                  <dt>
                    {entry.term.ja} <span className="muted">({entry.term.en})</span>
                  </dt>
                  <dd>{lang === "ja" ? entry.ja : entry.en}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
