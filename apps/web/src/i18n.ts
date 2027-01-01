export type Lang = "ja" | "en";

export const STRINGS = {
  appTitle: { ja: "Lean で学ぶ証明", en: "Proving with Lean" },
  tagline: {
    ja: "数学の命題を書き、判定はブラウザの中の Lean に任せる学習アプリ",
    en: "Write mathematical proofs; Lean in your browser checks them",
  },
  mainNav: { ja: "メインナビゲーション", en: "Main navigation" },
  languageGroup: { ja: "言語 / Language", en: "Language / 言語" },
  skipToContent: { ja: "本文へ移動", en: "Skip to content" },
  learningMap: { ja: "学習マップ", en: "Learning map" },
  glossary: { ja: "用語集", en: "Glossary" },
  settings: { ja: "設定", en: "Settings" },
  close: { ja: "閉じる", en: "Close" },
  theorem: { ja: "定理（読み取り専用）", en: "Theorem (read-only)" },
  editorLabel: { ja: "あなたの証明", en: "Your proof" },
  check: { ja: "判定する", en: "Check" },
  checking: { ja: "判定中…", en: "Checking…" },
  checkHint: { ja: "Ctrl/⌘ + Enter でも判定できます", en: "or press Ctrl/⌘ + Enter" },
  hint: { ja: "ヒント", en: "Hint" },
  nextHint: { ja: "次のヒント", en: "Next hint" },
  hintsDone: { ja: "ヒントはここまでです", en: "No more hints" },
  showAnswer: { ja: "解答を表示する", en: "Show the answer" },
  hideAnswer: { ja: "解答を隠す", en: "Hide the answer" },
  answerNote: {
    ja: "解答を表示すると、あなたの解答に置き換わります（記録されます。減点はありません）。",
    en: "Showing the answer replaces your draft (it is recorded; there is no penalty).",
  },
  symbols: { ja: "記号", en: "Symbols" },
  autoCheck: { ja: "自動判定", en: "Auto-check" },
  saved: { ja: "保存済み", en: "Saved" },
  previousResult: {
    ja: "下は編集前の結果です。もう一度判定してください。",
    en: "This is the result before your last edit. Check again.",
  },
  staleHint: { ja: "（前回の結果）", en: "(previous result)" },
  diagnostics: { ja: "診断", en: "Diagnostics" },
  result: { ja: "判定結果", en: "Result" },
  goals: { ja: "残っているゴール", en: "Remaining goals" },
  axiomsUsed: { ja: "依存した公理", en: "Axioms used" },
  disallowed: { ja: "許可されていない公理", en: "Disallowed axioms" },
  methodUsed: { ja: "使われた方法", en: "Method used" },
  prev: { ja: "前の問題", en: "Previous problem" },
  next: { ja: "次の問題", en: "Next problem" },
  chapterProgress: { ja: "章の進み具合", en: "Chapter progress" },
  splitter: { ja: "左右の幅を変える", en: "Resize the two columns" },
  oneColumn: { ja: "1カラム", en: "One column" },
  twoColumns: { ja: "2カラム", en: "Two columns" },
  completed: { ja: "完了", en: "done" },
  concepts: { ja: "概念", en: "Concept" },
  runtimeTitle: { ja: "Lean 実行環境", en: "Lean runtime" },
  runtimeIdle: { ja: "まだ読み込まれていません", en: "Not loaded yet" },
  runtimeSized: {
    ja: "ダウンロードサイズ",
    en: "Download size",
  },
  runtimeMetered: {
    ja: "通信量のかかる回線では、ダウンロード前にサイズを確認してください。",
    en: "On a metered connection, check the size before downloading.",
  },
  downloadAndStart: { ja: "ダウンロードして開始する", en: "Download and start" },
  downloading: { ja: "ダウンロード中", en: "Downloading" },
  starting: { ja: "Lean を起動中…", en: "Starting Lean…" },
  ready: { ja: "準備完了", en: "Ready" },
  failed: { ja: "起動に失敗しました", en: "Failed to start" },
  retry: { ja: "再試行", en: "Retry" },
  clearCache: { ja: "キャッシュを消去", en: "Clear cache" },
  copyEnv: { ja: "環境情報をコピー", en: "Copy environment info" },
  copied: { ja: "コピーしました", en: "Copied" },
  failNetwork: {
    ja: "ネットワークに接続できませんでした。回線を確認してもう一度お試しください。",
    en: "Could not reach the network. Check your connection and try again.",
  },
  failManifest: {
    ja: "Lean パッケージの目録が見つかりませんでした。",
    en: "The Lean package manifest was not found.",
  },
  failIntegrity: {
    ja: "ダウンロードしたファイルが壊れています（ハッシュ不一致）。キャッシュを消去して再試行してください。",
    en: "A downloaded file is corrupt (hash mismatch). Clear the cache and retry.",
  },
  failStartup: {
    ja: "Lean の起動に失敗しました。再試行しても直らない場合は、環境情報をコピーしてお知らせください。",
    en: "Lean failed to start. If retrying does not help, copy the environment info and let us know.",
  },
  failMemory: {
    ja: "メモリが不足しました。タブを閉じて再試行してください。",
    en: "Out of memory. Close other tabs and retry.",
  },
  failCache: {
    ja: "キャッシュの読み書きに失敗しました。キャッシュを消去して再試行してください。",
    en: "The cache could not be used. Clear it and retry.",
  },
  timeoutMsg: {
    ja: "判定が長すぎるため中止しました。下書きは保持されています。",
    en: "Checking took too long and was stopped. Your draft is kept.",
  },
  verdictAccepted: { ja: "正解です", en: "Correct" },
  verdictMethod: {
    ja: "Lean の証明としては正しいのですが、この問題の条件に合いません",
    en: "A valid Lean proof, but it does not fit this problem's conditions",
  },
  methodTactics: { ja: "`by` ブロック", en: "a `by` block" },
  methodTacticsHint: {
    ja: "この問題は式で書く練習なので、`by` は使えません。第7章から使えるようになります。",
    en: "This problem practises writing the proof as an expression, so `by` is not accepted here. It becomes available in chapter 7.",
  },
  methodForbiddenHint: {
    ja: "この問題では使わないと決めた名前が入っています。ヒントの書き方で解いてみてください。",
    en: "The proof uses a name this problem is meant to be solved without. Try the route in the hints.",
  },
  verdictAxioms: {
    ja: "許可されていない公理に依存しています",
    en: "Depends on an axiom that is not permitted here",
  },
  verdictIncomplete: {
    ja: "証明が完成していません（穴が残っています）",
    en: "The proof is not finished (holes remain)",
  },
  verdictSyntax: { ja: "文法エラーです", en: "Syntax error" },
  verdictRejected: {
    ja: "証明として認められません",
    en: "Not accepted as a proof",
  },
  verdictIndeterminate: { ja: "判定できません", en: "Could not decide" },
  fontSize: { ja: "文字サイズ", en: "Font size" },
  editorMode: { ja: "エディタ", en: "Editor" },
  editorRich: { ja: "リッチ（CodeMirror）", en: "Rich (CodeMirror)" },
  editorPlain: { ja: "シンプルなテキストエリア", en: "Plain text area" },
  exportProgress: { ja: "進捗を書き出す", en: "Export progress" },
  importProgress: { ja: "進捗を読み込む", en: "Import progress" },
  importFailed: {
    ja: "読み込めませんでした。書き出した JSON を選んでください。",
    en: "Import failed. Choose a JSON file produced by the export.",
  },
  imported: { ja: "進捗を読み込みました", en: "Progress imported" },
  noProblems: { ja: "この章の問題はまだありません", en: "No problems in this chapter yet" },
  comingSoon: { ja: "近日公開", en: "Coming soon" },
  checkInBrowser: {
    ja: "判定はあなたのブラウザの中だけで行われます。証明文がサーバに送られることはありません。",
    en: "Checking happens only in your browser. Your proof text is never sent to a server.",
  },
  oldVersionNote: {
    ja: "古い版の完了記録は、その版の結果として保持されます。",
    en: "Completions from an older version are kept as results of that version.",
  },
} as const;

export type StringKey = keyof typeof STRINGS;

export function t(lang: Lang, key: StringKey): string {
  return STRINGS[key][lang];
}
