# リポジトリレビュー: 「意味のないコード」と「中身のない文章」の検知

対象: `main` (`f4fe8d3`) を基点とする `arena/fd85eb78-lean-tour`
日付: 2027-01-01

このレポジトリは全体として出来がよく、**中核（判定器・パッケージ読込・内容そのもの）に手を入れる必要はほとんどない**。
問題はむしろ周辺にある。具体的には

1. **読まれないコード・効かないデータ**（未使用の i18n キー、未使用の export、誰も読まない content フィールド、届かない分岐、リポジトリに入った `.pyc`）
2. **コードが裏づけていない記述**（README とソースコメントが「CI が Wasm と native の判定を比較している」と書いているが、そんなワークフローは存在しない。テストケース数 "159" は実際には 840）
3. **翻訳が片側だけ間違っている箇所**（`em-forall` の英語ヒントは解答として成立しない項を提示している）

1 と 3 は機械で検知できる。だから「レビューで指摘する」だけで終わらせず、**検知器をレポジトリに置いた**（`scripts/audit-slop.mjs`、`npm run audit`、CI で実行）。
以下、(A) すでに直したもの、(B) 提案だけして残したもの、に分けて書く。

---

## 0. まず動かす

```sh
npm run audit        # 0 error, 8 note（このブランチの状態）
npm run audit -- --strict   # note も失敗にする（CI を厳しくしたいとき）
npm run audit -- --json     # 機械可読
```

---

## 1. 検知器 `scripts/audit-slop.mjs`

型検査とコンパイルでは見えないものだけを見る。チェックは 4 群・23 種。

### (a) 意味のないコード

| チェック | 何を見るか | 重要度 |
| --- | --- | --- |
| `unused-i18n` | `i18n.ts` に訳があるのに `t(lang, "…")` で一度も引かれないキー | error |
| `stale-lint-directive` | 導入していない linter を黙らせる `eslint-disable` / `prettier-ignore` | error |
| `hardcoded-ui-string` | 翻訳表の外に出た日本語（英語モードでもそのまま出る文字列） | error |
| `unused-script-export` | どこからも import されない `scripts/*.mjs` の export | note |
| `unused-public-export` | 唯一の利用側（`apps/web`）が一度も名指ししない公開 API | note |
| `unused-css-class` | `index.css` にあるが JSX が付けないクラス（`` `result-${verdict}` `` のようなテンプレート合成は考慮） | note |
| `unread-content-field` | スキーマにも content にもあり、どこからも読まれないフィールド | note |
| `content-not-shown` | 検証はされるが画面に出ないフィールド | note |
| `unknown-content-field` | content にだけ存在し、スキーマにもコードにもないフィールド | note |
| `tracked-artefact` / `gitignore-gap` | 生成物・バイトコードのコミット、`.gitignore` の穴 | error |
| `todo-marker` | `TODO`/`FIXME`/`XXX`/`HACK` | note |

### (b) コードが裏づけていない記述

| チェック | 何を見るか | 重要度 |
| --- | --- | --- |
| `readme-number` | README の「N problems / N chapters / N (native) test cases」を `content/` と `scripts/cases.mjs` から再計算して照合 | error |
| `doc-npm-script` | 文書中の `npm run X` が `package.json` に存在するか | error |
| `claimed-ci-parity` | 「CI が比べている」と書いてあるのに、その比較をするワークフローがない | note |

### (c) 中身のない文章・翻訳のズレ

| チェック | 何を見るか | 重要度 |
| --- | --- | --- |
| `code-span-parity` | 同じ問題の ja / en で、インラインコードが指す Lean 宣言名が食い違う | note |
| `duplicate-statement` / `duplicate-hint` | 同一の問題文・同一のヒント段 | error |
| `repeated-sentence` | 3 問以上で一字一句同じ文（テンプレート化した説明） | note |
| `hollow-phrase` | "It's important to note"・「重要なのは」「覚えておきましょう」等のフィラー | note |
| `unrenderable-markdown` | アプリが生の記号として表示してしまう Markdown（太字・リンク・箇条書き） | error |
| `ja-bracket-style` | 日本語の地の文に混ざった半角括弧 | note |
| `trailing-whitespace` | 行末空白 | error |

### (d) 例外の扱い

誤検知は `scripts/slop-allowlist.json` に**理由つき**で書く。理由のない除外はそれ自体がエラーになる（除外リストが「黙らせる道具」に堕落するのを防ぐ）。

```json
{ "hardcoded-ui-string": [ { "match": ">日本語<", "reason": "言語名は各言語で書くのが慣例" } ] }
```

---

## 2. 検知結果（このブランチの現状: error 0 / note 8）

| 種別 | 件数 | 代表例 |
| --- | --- | --- |
| 未使用 i18n キー | 6 → **0** | `saving`, `noAxioms`, `notYet`, `runtimeManifest`, `progressOf`, `allDone` |
| リポジトリ内の生成物 | 1 → **0** | `lean/wasm/__pycache__/build.cpython-311.pyc`（35 KB のバイトコード） |
| 存在しない lint 指示 | 1 → **0** | `App.tsx` の `// eslint-disable-next-line react-hooks/exhaustive-deps`（ESLint 未導入） |
| 翻訳表の外の日本語 | 1 → **0**（除外 1） | 「1カラム」「2カラム」、`aria-label="main"` |
| 裏づけのない数値 | 1 → **0** | 「159 native test cases」→ 実際は 840 |
| 裏づけのない CI 記述 | 4 → **0** | README / `Judge.lean` / `Main.lean` / `test-solutions.mjs` |
| ja/en のコード参照ズレ | 2 → **0** | `em-forall` の英語ヒントが別問題の解答 |
| 誰も読まない content フィールド | 3 → **1** | `forbiddenSyntax`（全問 `[]`・判定器も未実装）と `phase`（`allowTactics` と完全重複）を削除。残るは `leanEnvironment` |
| 検証するが表示しない | 3 | `prerequisites`（135/136 問が保持）、`negatives`/`expect`（ブラウザにまで配信） |
| 公開 API 過多 | 2 群 | `lean-runtime` の 9 名、`content-schema` の 2 名 |
| テンプレート文 | 20 文 | 「The answer is a function of `h`.」が 8 問で共通 など |

---

## 3. このブランチで直したもの

### 3.1 削除した死んだコード

| 場所 | 内容 |
| --- | --- |
| `lean/wasm/__pycache__/build.cpython-311.pyc` | 追跡解除＋`.gitignore` に `*.pyc` / `__pycache__/` |
| `scripts/build-content.mjs` | `export const paths = { root, contentDir, existsSync }` ——誰も使わない。`existsSync` の import もこのためにあった |
| `scripts/build-content.mjs` | `splitHints` の不要な `export` |
| `packages/lean-runtime/src/{worker,adapter}.ts` | `ping`/`pong` メッセージ ——どちらからも送られない。`adapter` 側は `case "pong": break;` だけだった |
| `apps/web/src/i18n.ts` | 未使用 6 キー |
| `apps/web/src/App.tsx` | 導入していない ESLint 向けの `eslint-disable` コメント |

### 3.2 表示とアクセシビリティのバグ

| 症状 | 修正 |
| --- | --- |
| 学習マップの章要約に**バッククォートがそのまま出る**（10 章中 6 章の要約に `` ` `` を含む） | `<p>{c.summary[lang]}</p>` → `renderInline(...)` |
| スキップリンクの飛び先が `<label>`（フォーカス不能）で、実質機能していない | `<main id="main" tabIndex={-1}>` へ飛ばす。文言も `skipToContent` に |
| 左右分割バーの `aria-label` が「章の進み具合」（コピペ由来） | `splitter`（「左右の幅を変える」）に |
| カラム切替ボタンが英語モードでも「1カラム」 | `oneColumn`/`twoColumns` を i18n へ |
| `<nav aria-label="main">` が未翻訳 | `mainNav` を i18n へ |
| 言語を切り替えても `<html lang>` が `ja` のまま | `document.documentElement.lang` を追従させる |

### 3.3 コードが裏づけていない記述を、裏づけのある記述に

- README「the 159 native test cases judged identically in Wasm」→ 実際は **840 ケース**であり、**native と Wasm を比較する仕組みは存在しない**。数値を実測に合わせ、「比較は自動化されていない」と明記。
- `lean/Judge.lean` / `lean/Main.lean` / `scripts/test-solutions.mjs` の「CI compares the verdicts of the two builds」→ 事実に反するので、native のみが自動であることを書いた。
- `packages/lean-runtime/src/manifest.ts` の例 `init-0.a1b2c3d4e5f6.pack.gz` → 実ファイル名は `.pack`（README 自身が「`*.gz` にしてはいけない」と説明している）。
- `packages/content-schema/src/index.ts` の「`validate-content.mjs` はこの型で検査する」→ 実際は型を import していない。**JavaScript で規則を書き直している**ので、型と検証器がずれても気づけない（→ P1-1）。

### 3.4 コンテンツの誤り

- `content/chapters/09-classical/01-em-forall/hints.en.md` 第3段: `` `propext ⟨fun _ => True.intro, fun _ => ⟨id, id⟩⟩` `` は `∀ P : Prop, P ∨ ¬P` の証明ではない（解答は `Classical.em`）。英語話者だけが嘘のヒントを見ていた。修正済み。
- `and-swap-middle` の英語ヒント第2段が、日本語にある具体項 `And.intro h.2.2 h.2.1` を落としていた。補った。

> ヒントは**どのテストにも掛かっていない**（`test:solutions` は `solutions` と `negatives` しか見ない）。今回の 2 件はどちらもテストで見つからない類の誤りで、`code-span-parity` が拾った。→ P1-4

### 3.5 仕組みとして追加

- `scripts/cases.mjs`: 判定ケースの生成を 1 箇所に集約（`test-solutions.mjs` と監査が同じ数え方を使う）。
- `scripts/audit-slop.mjs`, `scripts/slop-allowlist.json`, `npm run audit`、CI の「Build and validate the course content」ステップに `npm run audit` を追加。
- `lean/wasm/patches/`: `0003` のヘッダが "QED patch 4"、`0005` はヘッダ無しだったので整理（`git apply` には影響しない位置）。

---

## 4. 提案（未適用・優先度順）

### P0 —— 静的な番犬を増やす（このレビューの本体）

**P0-1. ESLint + typescript-eslint + react-hooks を入れる**
今この repo には formatter も linter も無い。証拠は 2 つ:
`App.tsx:75` だけシングルクォートで、`}` の前に空白が 2 つ、120 文字超の行が 9 本。
そして `eslint-disable-next-line react-hooks/exhaustive-deps` という**効いていない指示**が残っていた（削除済み）。
`react-hooks/exhaustive-deps` を実際に有効にすると、`App.tsx:199` 付近の「ref を state に同期する」effect 群と、
`progress` を依存に持つ effect（毎回の保存でデバウンスが張り直される）がまとめて可視化される。導入は `eslint@9` + flat config で 30 分程度。

**P0-2. `npm run audit` を PR の必須チェックに**
`ci.yml` に入れた。`--strict` にすると note（未使用 export 等）も落とせる。まずは error のみで運用し、
`allowlist` に理由を書き足しながら厳しくしていくのが現実的。

**P0-3. コンテンツのレンダリング可能性を検証する**
`renderLite` は段落・インラインコード・フェンス付きコードしか解釈しない。箇条書きや太字を content に書くと、
**生の `-` や `**` が学習者に見える**（今回のバグと同じ種類）。`audit-slop` に `unrenderable-markdown` を入れたので
土台はできている。`validate-content.mjs` 側にも同じ規則を置くと、content を書く人に近い場所で止まる。

### P1 —— 「検証している」という主張を本物にする

**P1-1. content-schema の型と `validate-content.mjs` の二重管理をやめる**
型（TS）と検証（JS）が独立していて、片方だけ更新しても誰も気づかない。
`validate-content.mjs` から `@lean-tour/content-schema` を import して `satisfies` で照合するか、
スキーマを JSON Schema にして TS 型をそこから生成する。少なくとも「スキーマにあるフィールドが
`course.json` に必ず存在するか」は機械で照合すべき。

**P1-2. `forbiddenSyntax` を実装するか消すか決める**
スキーマの説明は「判定器が強制し、問題ごとに報告する」だが、判定器は読んでおらず、
136 問すべて `[]`。**「機能のつもりのデータ」**の典型。実装は `Judge.lean` の `parseAll` 後か `elabAnswer` 前に
禁止構文を検査する形が素直。不要なら 136 ファイルから削除（機械的に可能）。

**P1-3. native と Wasm の判定一致を自動で取る**
README・`Judge.lean`・`Main.lean` が「2 つのビルドを比べている」と書いていたが、比較は存在しない。
`lean/wasm/build.py` の成果物は Node から読み込めるので、`scripts/compare-browser-build.mjs` を作り、
`scripts/cases.mjs` の 840 ケースを両方で回して verdict を突き合わせるのが筋。
`.github/workflows/lean-wasm.yml` は成果物を上げるだけで**誰も消費していない**（deploy は自前で再ビルド）なので、
このワークフローを「比較」の置き場にするのが自然な流れ。

**P1-4. ヒントを判定器に掛ける**
現状 `solutions` と `negatives` だけが検証される。最終ヒント（多くの問題で解答そのもの）に含まれる
インラインコードのうち、項として成立するものを `accepted` 判定する追加ケースを `scripts/cases.mjs` に足せば、
`em-forall` 型の事故は自動で止まる。少なくとも「最終ヒントに書かれた項が `rejected` にならない」ことは保証したい。

**P1-5. 数値は本文に書かず、生成する**
「159 / 840」の事故を根絶するには、`readme-number`（入れた）だけでなく README の数値を生成に寄せるのが本筋
（`content:docs` のようなスクリプトでカウント部分だけ差し替える）。

### P2 —— アプリの構造

**P2-1. `App.tsx` 916 行・25 個の `useState` を分割する**
1 コンポーネントに「問題選択・エディタ・判定・進捗保存・設定・用語集・分割バー」が同居している。
`useLeanCheck`（判定と revision/seq 管理）、`useProgress`（保存・hydrate）、`LearningMap`、`Glossary`、
`ResultPanel` に割ると、下の P2-2/P2-3 のバグも自然に消える。
なお**問題切替のロジックが 2 箇所に写経されている**（`useEffect` の初期化と `selectProblem`）。
`initialisedForRef` という ref で両者を調停しているのは、その重複の症状。

**P2-2. `store.ts` の IndexedDB 接続を毎回開き直している**
`openDb()` が `kvGet`/`kvSet` のたびに `indexedDB.open` する。接続は使い捨てで `close()` もされない。
保存はデバウンス 350ms ごとなので、タイプ中に接続が積み上がる。モジュールスコープで
`let db: Promise<IDBDatabase | undefined>` をキャッシュするだけでよい。`onblocked` も未処理。

**P2-3. flush されないタイマーと、破棄されない Worker**
- `App.tsx:246` の `setTimeout(45s)` は判定成功後もクリアされない（`finally` で `clearTimeout`）。
- `adapter` はレンダー中に生成され、アンマウント時に `dispose()` されない（`dispose()` は実装済みだが呼び出し元ゼロ）。
  React の StrictMode では開発時に mount/unmount が二重になるため、Worker が 1 つ漏れる。

**P2-4. 型の二重定義**
`Settings.lang: "ja" | "en"` は `i18n.ts` の `Lang` と同義、`ProblemProgress.verdict?: string` は
`lean-runtime` の `Verdict` を緩めただけ。`string` を受けるために `isCompleted` が文字列比較になっている。
`Verdict` を import して 1 箇所で定義したい。

**P2-5. 到達しない分岐**
`packages/lean-runtime/src/loader.ts:125` の `if (out === null)` は、`call()` が `_judge_check` で `null` を返さないため
到達しない（`null` は `_judge_init` 専用）。「the judge returned nothing」という detail は実際には出ない。

**P2-6. `validate-content.mjs` の循環チェックの非対称**
章の前提は「より小さい番号のみ」を許すので、**章の循環は原理的に起こりえない**（コード中にも
「the check above already implies order, kept for clarity」と自認がある）。一方、問題の前提は順序を
検査していないので、循環チェックが唯一の防波堤になっている。章と同じ「前の問題のみ」制約を入れれば
両方のチェックが不要になり、検証器が短くなる。

**P2-7. 用語集モーダル**
`role="dialog" aria-modal="true"` だが、Esc で閉じない・フォーカスが閉じ込められない・背景クリックのみ。
WCAG 2.2 AA を名乗る README の記述に合わせるなら `Escape` と `Tab` 循環は入れたい。

**P2-8. 小さな実装の穴**
- `exportProgress`: `a.click()` の直後に `URL.revokeObjectURL` → Safari でキャンセルされることがある（`setTimeout` で遅延）。
- `copyEnvInfo`: clipboard 失敗を無言で握り潰している（ボタンが無反応に見える）。
- `build.py`: `--jobs` の既定が `os.cpu_count()` で `None` になり得る（`-jNone` で make が落ちる）。
- `deploy.yml`: `elan-init.sh` をバージョン指定なしで curl している（供給網の観点で固定したい）。
- `netlify.toml`: CSP が無い。`script-src 'self' blob:` / `worker-src blob:` / `wasm-unsafe-eval` を明示すると、
  Blob URL からモジュールを読む現在の設計を保ったまま守りを固められる。

**P2-9. `prerequisites` と `negatives` をブラウザに送っている**
`prerequisites` は 136 問中 135 問が持ち、検証もされるが UI は一切使わない（学習順の制御は未実装）。
`negatives` は `test-solutions` 専用のテストデータなのに `course.json` に載って配信される。
「学習者に見せる or ビルドに留める」を決めると、`course.json` もアプリも小さくなる。

### その他（記録だけ）

- `lean/wasm/patches/0001` のヘッダは "Emscripten 6.0.13" と書いているが、実際のビルドは 4.0.21 固定。QED 由来の記述が
  そのまま残っている可能性が高い。バージョンは manifest に記録されるので実害はないが、読む人を混乱させる。
- `licenses/QED-NOTICE.txt` は QED 本体の NOTICE 全文で、その大半（fixtures の由来、Left to Solve の証明など）は
  この repo がコピーしていない対象についての記述。Apache-2.0 §4(d) の要請は「コピーした部分に帰属する NOTICE」なので、
  該当箇所（Wasm パッチ 0001–0003）に絞ると誤解が減る。
- `.github/workflows/lean-wasm.yml` は成果物を 14 日保持するだけで、消費する側がいない（P1-3 と併せて整理）。
- `README.md` の `em dash`/セミコロン多用など英語の文体は全体に硬質で統一されている。**翻訳の質は高い**（下記 5）。

---

## 5. 「知能が低い LLM らしい文章」の実際の検知結果

語彙について機械的に測った結果、**よくある LLM slop の指標はほぼゼロ**だった:（ただしこれは「文章が自然か」の話で、「説明が正しいか」は測っていない。実際に第2巡で読み直すと、説明の誤りが十数件見つかった → §7）

| 指標 | 実測 |
| --- | --- |
| "It's important to note" / "Let's dive in" / "In summary" 等 | 0 |
| `delve` / `leverage` / `robust` / `seamless` / `comprehensive` 等 | 0 |
| 「重要なのは」「覚えておきましょう」「〜について見ていきます」 | 0 |
| 文長のばらつき（変動係数） | ja 文 0.43 / hint 0.79、en 文 0.42 / hint 0.58（機械的な均一さはない） |
| 行末空白・二重空白 | 0 |

一方で、**「LLM がやりがちな文章」がコードとドキュメント側に集中していた**:

1. **もっともらしいが裏づけのない検証の主張**（最重要）— 「CI が 2 つのビルドの判定を比較している」「159 ケースが Wasm でも一致した」。
   どちらも存在しない仕組みについて書かれていた。文章として自然で、しかも**読者を安心させる方向に嘘をつく**タイプ。
   → 対策は `claimed-ci-parity` と `readme-number`（実装済み）。
2. **「機能のつもり」のデータ** — `forbiddenSyntax`（全問空・未実装／第2巡で削除）、`leanEnvironment`、問題ごとの `schemaVersion`、
   誰も表示しない `prerequisites`。宣言だけがあり、動かすコードがない。
3. **同じ説明の反復** — 3 問以上で一字一句同じ文が 20 個（「The answer is a function of `h`.」が 8 問 など）。
   ペア問題（項版/タクティクス版）の定型文は意図的だが、ヒント第1段が全問同じ書き出しなのは改善余地がある。
4. **片側だけの翻訳** — `em-forall` の英語ヒントが別問題の解答を指していた。日本語だけ読む人には見えないバグ。
5. **コピペ由来のラベル** — 分割バーの `aria-label` が「章の進み具合」、カラム切替だけ日本語のまま。

つまりこの repo の「LLM っぽさ」は、**文章の語彙ではなく、文章の主張と実装の差分**に出ている。
だから検知器も、語彙リスト（`hollow-phrase`）より**照合系**（`readme-number`, `claimed-ci-parity`, `code-span-parity`,
`unread-content-field`）のほうが効く。実際、今回見つかった実害はすべて照合系が拾った。

---

## 6. 次にやるなら（順番）

1. `P0-1` ESLint（flat config）＋ `P0-2` CI で `npm run audit`
2. `P1-1` スキーマと検証器の一本化 → `P1-2` `forbiddenSyntax` の決着（消すのが早い）
3. `P1-4` 最終ヒントを判定器に掛ける（コンテンツ事故の再発防止。§7 の hint 修正の続きも兼ねる）
4. `P2-1` `App.tsx` 分割 → `P2-2`/`P2-3`（接続・タイマー・Worker のリーク）が自然に解消
5. `P1-3` native/Wasm 比較を CI に（`lean-wasm.yml` の成果物を消費する形で）

---

## 7. 第2巡: 教材の中身そのものを読んで直した（`fc3aebf`）

§5 の指標は語彙しか見ていない。「教材として正しいか」は別問題で、136 問の statement と hint を
ja/en 両方読み直したところ、機械では拾えない誤りがまとまって出てきた。以下は**すべて修正済み**。

### (a) 説明が間違っている

| 問題 | 書いてあったこと | 実際 |
| --- | --- | --- |
| `04-not-false` | 「`¬False` は False から矛盾への関数」 | `¬P` は `P → False`。`¬False` は `False → False` であって「矛盾への関数」ではない |
| `13-heq-congr` | 「`h` で型を運ぶと、運ぶ前は `HEq.rfl` の形に揃います」 | 文として意味が通らない。「運ぶ前」が何を指すか不明 |
| `14-proof-irrel` | 「定義的に**無味別**（proof irrelevant）」 | 「無味別」は存在しない語。`rfl` で閉じる理由も「定義的」ではなく proof irrelevance |
| `08-false-premise` | 「`0 = 1` の**否定**は `Nat.noConfusion` で得られます」 | 得られるのは否定ではなく任意の型の値。`Nat.noConfusion h` の説明になっていない |
| `01-zero-add` | 「これは第7章で一度だけ書く項版です」 | 第7章の中で自分自身を指す自己言及。章内の位置づけの説明になっていない |
| `01-em-forall` | 「第8章までの論理では証明できません**でした**」 | 時制がずれている（読者は今から解く） |
| `11-compute-add` / `12-compute-mul` | 「カーネルが計算できます」だけ | どう計算が進むか（第2引数についての再帰）が書かれていない |

### (b) 本文と判定機が矛盾していた（いちばん悪い種類）

- 第1章 `eq-refl-nat` / `eq-refl-prop` は、本文で「この章では `rfl` ではなく `Eq.refl` と書きます」と
  指示しながら、`forbiddenConstants: ["rfl"]` で `rfl` を**禁止**していた。しかも同じ第1章の
  `decide-true` は `rfl` で解く。読者から見ると「書くなと言われた書き方で、他の問題は解けている」状態。
  → 禁止を解除し、本文を「`rfl` は `Eq.refl` の略記。ここでは見えるように書いてみる」に変更。
- `eq-symm` に「この章から略記の `rfl` も使えます。制限はありません。」という講義メモが残っていた。
  問題の説明ではなく、コース全体のルールの断片。→ 削除。
- `contrapositive` の「逆向きの `¬¬Q → ...` のような主張は、この章の範囲ではありません」は、
  自分の問題の言い換えを雑に扱った上で「範囲外」とだけ言う。→ 逆向きが**古典論理を要する**理由と
  第9章への参照に置き換え（第9章に実際にその体系があるので、約束は果たされる）。

### (c) 日本語と英語が混ざった語・不自然な用語

- 「タクティクス」13か所 → 「タクティク」（Lean 日本語文献の標準表記）。
- 第8章タイトル「Term とタクティクス」→「証明項とタクティク」。章の要約も `intro`/`cases`/`exact`/`rw`
  の対応が箇条書きの羅列だったので文にした。
- 日本語本文に素で混じっていた `match` / `cases`（コード表記なし）をバッククォートに。
- 問題タイトル 15 件（「真ん中の入れ替え」「0 はすべて以下」「succ を右に足す計算」「定数な全称」
  「∀ の中の恒等写像」など）を、何を問う問題か分かる日本語に。

### (d) 説明が足りない / hint が本文の言い換えになっている

- `const-order` は**ゴールの型を本文に書いていなかった**（`Q → P → Q` だと分からないと解けない）。
- `and-idem` / `and-elim-right` / `and-reuse` / `or-inr` / `pow-succ-def` に「どこが山場か」を1文追加。
  ただし**答えそのものは本文に書かない**（答えは hint 3 に残す）。
- `iff-elim` / `compute-add` / `compute-mul` / `true-to-true` は hint 1 が本文の言い換えで、
  3段のはしごが実質2段だった。hint 1 を1段具体的な内容に差し替え。

### (e) 同じ文のコピペ

- 第7章の 9 ファイルに「（項の `rfl` でも受理されます）」が同文で入っていた → 初出の `pred-succ` だけに残す。
- `omega` の公理依存（`propext` / `Quot.sound`）の注記が 4 問で同文 → 第12問で1度だけ説明し、
  残りは「前の問題と同じ」と参照。
- 第8章の項版 5 問が全部「ペア問題の項版です。次の問題で…」で始まっていた → 各問の内容に合わせて書き分け。

### (f) 誰も読まないフィールドを消した

- `forbiddenSyntax`: 全 136 問に `forbiddenSyntax: []`。スキーマのコメントは
  「Enforced by the judge, reported per problem」と書いてあるが、`Judge.lean` にも
  `adapter.ts` にも読み手がいない。**「判定機が強制する」というコメント自体が裏づけのない主張**だった。
  → フィールドとコメントを削除（`sorry` の禁止は `sorryAx` で実際に効いている）。
- `phase`: `terms`/`tactics` が `allowTactics` の false/true と 112/24 で完全に一致。判定器も読まない。
  `validate-content.mjs` に「両者が一致すること」を確かめる規則だけがあった。
  → フィールドと規則を削除。

### 検証

```
npm run content:validate   # content ok: 10 chapters, 136 problems, ja/en complete
npm run audit              # 0 error(s), 8 note(s) — 136 problems, 840 judge cases
npm run typecheck          # 通過
```

判定ケース数（840）は変えていない。solution も negatives も触っていないので、判定器の挙動は
この修正の前後で同じ。「解き方が変わる修正」と「説明が変わる修正」を混ぜないため。

### まだ残っている（次の巡で読むところ）

1. **hint のはしごが実質2段のままの問題**がまだある（hint 1 が本文の言い換え）。
   機械検知は `repeated-sentence` 程度しか効かないので、読むしかない。
2. 第10章（`combined-terms`）の本文は他章より薄い。1問1〜2文で、組み合わせの理由づけがない。
3. 英語側は今回、修正した問題の周辺しか読んでいない。ja と en で**説明の量が違う**問題が残っている可能性。
4. `P1-4`（最終ヒントを判定器に掛ける）は未実装。hint 3 が「そのまま貼れば通る項」になっている問題が
   多いので、CI で一度通せば hint と解答のズレは機械で防げる。

---

## 付録: このレビューで使った手順（再利用可）

```sh
node scripts/build-content.mjs && npm run content:validate   # 前提: 内容が壊れていないこと
npm run typecheck && npm run build                            # 前提: 型とビルドが通ること
npm run audit                                                 # 意味のないコード / 裏づけのない記述
npm run audit -- --strict                                     # 厳しめ（note も失敗）
```

`--json` で機械可読。新しい検査を足すときは `report(check, level, where, message, hint)` を呼ぶだけでよく、
誤検知は `scripts/slop-allowlist.json` に**理由つき**で書く。
