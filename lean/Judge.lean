/-
The judge: does a learner's answer prove the exercise's theorem?

One source, two builds. The browser runs it as WebAssembly (`lean/wasm`) and CI runs it natively
(`lean/Main.lean`). Nothing compares the two automatically: CI only runs the native one, so a
verdict that differs between the builds is a thing to look for by hand (REVIEW.md, P1-3).

What it relies on, in order:

1. The statement comes from the course content, never from the learner. It is parsed and elaborated
   on its own, before the answer is looked at.
2. The answer is parsed as exactly one term, up to the end of the input. There is no surrounding
   file to break out of, so commands, macros and `end` tricks have nowhere to go.
3. The term is elaborated against the statement's type. Any error Lean reports is a rejection.
4. Lean's kernel checks the finished term against the statement's type. It also rechecks whatever
   the elaborator declared on the way: a term may contain `set_option debug.skipKernelTC true in`.
5. The axioms the term depends on, through every lemma it uses, must be on the exercise's list.

Only an answer that passes all of them is `accepted`. Anything the judge cannot decide, such as a
resource limit, is `indeterminate`, never a pass.
-/
import Lean.Data.Json.FromToJson
import Lean.Parser.Command
import Lean.Replay
import Lean.Util.CollectAxioms
import Lean.Util.CollectLevelMVars
-- `Lean.Meta` reaches these through `@[extern]`, so nothing else would link or initialize them.
import Lean.Compiler.IR.Meta
import Lean.Meta.ExprDefEq
import Lean.Meta.LevelDefEq
import Lean.Meta.Match.MatchEqs
import Lean.PrettyPrinter
import Lean.PrettyPrinter.Delaborator
-- Term notation. Elaborators register themselves when their module is initialized.
import Lean.Elab.App
import Lean.Elab.Binders
import Lean.Elab.BuiltinNotation
import Lean.Elab.BuiltinTerm
import Lean.Elab.Calc
import Lean.Elab.Extra
import Lean.Elab.LetRec
import Lean.Elab.Match
import Lean.Elab.Quotation
import Lean.Elab.StructInst
import Lean.Elab.StructInstHint
-- Tactics, for the last chapter.
import Lean.Elab.Tactic.AsAuxLemma
import Lean.Elab.Tactic.BoolToPropSimps
import Lean.Elab.Tactic.BuiltinTactic
import Lean.Elab.Tactic.Calc
import Lean.Elab.Tactic.Change
import Lean.Elab.Tactic.Classical
import Lean.Elab.Tactic.Congr
import Lean.Elab.Tactic.Conv.Basic
import Lean.Elab.Tactic.Conv.Change
import Lean.Elab.Tactic.Conv.Congr
import Lean.Elab.Tactic.Conv.Delta
import Lean.Elab.Tactic.Conv.Pattern
import Lean.Elab.Tactic.Conv.Rewrite
import Lean.Elab.Tactic.Conv.Simp
import Lean.Elab.Tactic.Conv.Unfold
import Lean.Elab.Tactic.Decide
import Lean.Elab.Tactic.Delta
import Lean.Elab.Tactic.ExposeNames
import Lean.Elab.Tactic.Ext
import Lean.Elab.Tactic.FalseOrByContra
import Lean.Elab.Tactic.Generalize
import Lean.Elab.Tactic.Guard
import Lean.Elab.Tactic.Induction
import Lean.Elab.Tactic.Injection
import Lean.Elab.Tactic.Lets
import Lean.Elab.Tactic.Match
import Lean.Elab.Tactic.Meta
import Lean.Elab.Tactic.NormCast
import Lean.Elab.Tactic.Omega
import Lean.Elab.Tactic.RCases
import Lean.Elab.Tactic.RenameInaccessibles
import Lean.Elab.Tactic.Repeat
import Lean.Elab.Tactic.Rewrite
import Lean.Elab.Tactic.Rfl
import Lean.Elab.Tactic.Rwa
import Lean.Elab.Tactic.Show
import Lean.Elab.Tactic.Simp
import Lean.Elab.Tactic.SimpArith
import Lean.Elab.Tactic.Simpa
import Lean.Elab.Tactic.Simproc
import Lean.Elab.Tactic.SimpTrace
import Lean.Elab.Tactic.SolveByElim
import Lean.Elab.Tactic.Split
import Lean.Elab.Tactic.Symm
import Lean.Elab.Tactic.Unfold

open Lean Meta Elab Term

namespace Judge

/-! ## The environment -/

/-- What a file without `import` lines sees: Lean's own `Init`. -/
def coreImports : Array Import :=
  #[{ module := `Init }, { module := `Init, isMeta := true }]

/--
Import `Init` once. The answer is checked as the body of a file starting with `module`, so only the
public part of the library is visible: every statement, and the definitions Lean exposes.

`modules` names the library's modules, one per line; their public files are then the only ones read.
When it is empty, Lean finds the files itself, which natively means all of them.
-/
@[export judge_boot]
def boot (root : String) (modules : String) : IO Environment := do
  searchPathRef.set [root]
  unsafe enableInitializersExecution
  let mut arts : NameMap ImportArtifacts := {}
  for line in modules.splitOn "\n" do
    unless line.isEmpty do
      let file := modToFilePath root line.toName
      arts := arts.insert line.toName (.ofArrays #[#[file "olean"], #[file "ir.sig", file "ir"]])
  importModules coreImports {} (trustLevel := 1024) (leakEnv := true) (loadExts := true)
    (level := .exported) (arts := arts)

/-! ## Requests and reports -/

/-- Every field is required, so that a mistyped policy cannot fall back to a laxer one. -/
structure Request where
  /-- `theorem name binders : type`, without a body. Trusted: it comes from the course content. -/
  declaration : String
  /-- The learner's answer. -/
  answer : String
  /-- The axioms an answer may depend on. -/
  permittedAxioms : Array String
  /-- Whether the exercise is about tactics. -/
  allowTactics : Bool
  /-- Constants the exercise is meant to be solved without. -/
  forbiddenConstants : Array String
  /-- Lean's `maxHeartbeats`, in thousands as the option counts them. -/
  maxHeartbeats : Nat
  deriving FromJson

/-- A range in the answer. Lines count from 1, columns from 0 in Unicode code points. -/
structure Span where
  line : Nat := 1
  column : Nat := 0
  endLine : Nat := 1
  endColumn : Nat := 0
  deriving ToJson, Inhabited

structure Diagnostic where
  severity : String
  span : Span
  text : String
  deriving ToJson, Inhabited

/-- A placeholder the learner left open, and what Lean still expects there. -/
structure Hole where
  span : Span
  goal : String
  deriving ToJson, Inhabited

/--
`verdict` is one of
* `accepted`: a complete proof by the required method,
* `method`: a complete proof, but not by the required method (`method` says why),
* `axioms`: a complete proof, but from axioms the exercise does not permit (`disallowedAxioms`),
* `incomplete`: placeholders or `sorry` are left,
* `rejected`: Lean found an error,
* `syntax`: the answer is not one term,
* `indeterminate`: a limit was reached or the judge itself failed; nothing is known.
-/
structure Report where
  verdict : String
  diagnostics : Array Diagnostic := #[]
  holes : Array Hole := #[]
  axioms : Array String := #[]
  disallowedAxioms : Array String := #[]
  method : Array String := #[]
  detail : String := ""
  deriving ToJson, Inhabited

def Span.ofPositions (start : Position) (stop? : Option Position) : Span :=
  let stop := stop?.getD start
  { line := start.line, column := start.column, endLine := stop.line, endColumn := stop.column }

def Span.ofSyntax (map : FileMap) (stx : Syntax) : Span :=
  match stx.getRange? with
  | some r => .ofPositions (map.toPosition r.start) (some (map.toPosition r.stop))
  | none => .ofPositions (map.toPosition 0) none

def severityName : MessageSeverity → String
  | .information => "information"
  | .warning => "warning"
  | .error => "error"

/-! ## Parsing -/

/-- A parser error, placed where Lean's own frontend places it (`Lean.Parser.mkErrorMessage`). -/
def parserDiagnostic (map : FileMap) (pos : String.Pos.Raw) (stack : Parser.SyntaxStack)
    (e : Parser.Error) : Diagnostic := Id.run do
  let mut pos := pos
  let mut stop? := none
  let mut e := e
  unless e.unexpectedTk.isMissing do
    if let some r := e.unexpectedTk.getRange? then
      pos := r.start
      stop? := some r.stop
    let unexpected := match e.unexpectedTk with
      | .ident .. => "unexpected identifier"
      | .atom _ v => s!"unexpected token '{v}'"
      | _ => "unexpected token"
    e := { e with unexpected }
    let trailing? := stack.toSubarray.findSomeRevM? (m := Id) fun stx =>
      if let .original (trailing := trailing) .. := stx.getTailInfo then some trailing else none
    if let some trailing := trailing? then
      if trailing.stopPos == pos then
        pos := trailing.startPos
  return {
    severity := "error"
    span := .ofPositions (map.toPosition pos) (map.toPosition <$> stop?)
    text := toString e }

/--
Read all of `input` as one `category`. Errors the parser recovers from count as errors, and so does
anything left over, an unfinished comment included.
-/
def parseAll (env : Environment) (category : Name) (input : String) :
    Except (Array Diagnostic) Syntax :=
  let ictx := Parser.mkInputContext input "<answer>"
  let p := Parser.andthenFn Parser.whitespace (Parser.categoryParserFn category)
  let s := p.run ictx { env, options := {} } (Parser.getTokenTable env) (Parser.mkParserState input)
  let s := if s.allErrors.isEmpty && !ictx.atEnd s.pos then s.mkError "end of input" else s
  if s.allErrors.isEmpty then
    .ok s.stxStack.back
  else
    .error <| s.allErrors.map fun (pos, stack, e) => parserDiagnostic ictx.fileMap pos stack e

/-! ## Elaboration -/

/-- Run `x` with its own message log. An exception ends in the log too; the result is then `none`. -/
def runCore (env : Environment) (text : String) (maxHeartbeats : Nat) (x : CoreM α) :
    IO (Option α × Core.State) := do
  let options := ({} : Options)
    -- one thread, and everything has happened when `x` returns
    |>.setBool `Elab.async false
    |>.set `maxHeartbeats maxHeartbeats
  let guarded : CoreM (Option α) :=
    tryCatchRuntimeEx (some <$> x) fun ex => do
      logException ex
      return none
  guarded.toIO { fileName := "<answer>", fileMap := FileMap.ofString text, options } { env }

/-- Everything logged, including what snapshot tasks hold back until they are awaited. -/
def allMessages (s : Core.State) : Array Message := Id.run do
  let mut messages := s.messages.toArray
  for task in s.snapshotTasks do
    for snapshot in task.get.getAll do
      messages := messages ++ snapshot.diagnostics.msgLog.toArray
  return messages

/-- Whether a message reports one of Lean's resource limits, so that a rejection would be unfair. -/
def isLimit (m : Message) : Bool :=
  (`runtime).isPrefixOf m.kind

/-- The theorem to prove: its closed type, and how many binders stand before the colon. -/
structure Statement where
  type : Expr
  numBinders : Nat

/-- Elaborate `theorem name binders : type`. Failure here is a mistake in the course content. -/
def elabStatement (env : Environment) (declaration : String) : IO Statement := do
  let text := declaration.trimAscii.toString ++ " := _"
  let fail {α} (what : String) : IO α :=
    throw <| IO.userError s!"the exercise's statement is broken: {what}\n{declaration}"
  let stx ← match parseAll env `command text with
    | .ok stx => pure stx
    | .error ds => fail <| "\n".intercalate (ds.map (·.text)).toList
  let thm := stx[1]
  unless stx.isOfKind ``Parser.Command.declaration && thm.isOfKind ``Parser.Command.theorem do
    fail "it is not a `theorem`"
  let signature := thm[2]
  let elaborated ← runCore env text 200000 <| MetaM.run' <| TermElabM.run' <|
    elabBinders signature[0].getArgs fun xs => do
      let type ← elabType signature[1][1]
      synthesizeSyntheticMVarsNoPostponing
      let type ← instantiateMVars (← mkForallFVars xs (← instantiateMVars type))
      if type.hasMVar || type.hasFVar || type.hasLevelParam || type.hasSorry then
        throwError "the type is not closed"
      unless ← isProp type do
        throwError "the type is not a proposition"
      return { type, numBinders := xs.size : Statement }
  match elaborated with
  | (some statement, s) =>
    let errors := (allMessages s).filter (·.severity matches .error)
    if errors.isEmpty then
      return statement
    fail <| "\n".intercalate (← errors.mapM (·.data.toString)).toList
  | (none, s) =>
    fail <| "\n".intercalate (← (allMessages s).mapM (·.data.toString)).toList

structure Elaborated where
  value : Expr
  holes : Array Hole

/-- The learner's own placeholders that are still open, with the goals they stand for. -/
def openHoles (open_ : Array MVarId) : TermElabM (Array Hole) := do
  let map ← getFileMap
  let mut seen : MVarIdSet := {}
  let mut holes := #[]
  for info in (← get).mvarErrorInfos.reverse do
    if seen.contains info.mvarId || !(info.kind matches .hole) then
      continue
    seen := seen.insert info.mvarId
    for goal in (← getMVars (mkMVar info.mvarId)) do
      if open_.contains goal then
        holes := holes.push {
          span := .ofSyntax map info.ref
          goal := (← goal.withContext (Meta.ppGoal goal)).pretty 72 }
  return holes

/-- Elaborate the answer as the body of the theorem, as Lean does for `theorem … := answer`. -/
def elabAnswer (statement : Statement) (answer : Syntax) : MetaM Elaborated := TermElabM.run' <|
  withDeclName `answer <| withRef answer <|
  forallBoundedTelescope statement.type (some statement.numBinders) fun xs goal => do
    let value ← elabTermEnsuringType answer goal
    synthesizeSyntheticMVarsNoPostponing
    unless (← getLetRecsToLift).isEmpty do
      throwError "`let rec` is not available in this course"
    let value ← instantiateMVars value
    let openGoals ← getMVars value
    let holes ← openHoles openGoals
    discard <| logUnassignedUsingErrorInfos openGoals
    let value ← instantiateMVars (← mkLambdaFVars xs value)
    discard <| logUnassignedLevelMVarsUsingErrorInfos (collectLevelMVars {} value).result
    return { value, holes }

/-! ## The required method -/

/-- Whether Lean ran a tactic. Also true for notation that hides one, such as `‹P›`. -/
partial def hasTactic : InfoTree → Bool
  | .context _ t => hasTactic t
  | .node (.ofTacticInfo _) _ => true
  | .node _ children => children.any hasTactic
  | .hole _ => false

def usedTactics (s : InfoState) : Bool :=
  s.trees.any hasTactic || s.assignment.toList.any fun (_, t) => hasTactic t

/-! ## The verdict -/

/-- The name the finished proof is checked under. No answer can refer to it. -/
def proofName : Name := `Judge._proof

def check (env : Environment) (request : Request) : IO Report := do
  let statement ← elabStatement env request.declaration
  let stx ← match parseAll env `term request.answer with
    | .ok stx => pure stx
    | .error diagnostics => return { verdict := "syntax", diagnostics }
  let (elaborated?, s) ← runCore env request.answer request.maxHeartbeats <|
    MetaM.run' <| elabAnswer statement stx
  let messages := allMessages s
  let diagnostics ← messages.mapM fun m => return {
    severity := severityName m.severity
    span := .ofPositions m.pos m.endPos
    text := (← m.data.toString).trimAscii.toString : Diagnostic }
  let report : Report := { verdict := "indeterminate", diagnostics }
  let errors := messages.filter (·.severity matches .error)
  if errors.any isLimit then
    return { report with detail := "limit" }
  let some { value, holes } := elaborated? |
    return if errors.isEmpty then { report with detail := "exception" }
      else { report with verdict := "rejected" }
  let report := { report with holes }
  if !holes.isEmpty && errors.size ≤ holes.size then
    return { report with verdict := "incomplete" }
  unless errors.isEmpty do
    return { report with verdict := "rejected" }
  if value.hasSorry || value.hasMVar then
    return { report with verdict := "incomplete" }

  -- From here on only the kernel's word and the axioms count. Everything the answer declared on the
  -- way is checked again, starting from the library as `boot` loaded it.
  let auxiliary : Std.HashMap Name ConstantInfo :=
    s.env.toKernelEnv.constants.map₂.toList.foldl (init := {}) fun m (n, info) => m.insert n info
  let kernelEnv ← try env.toKernelEnv.replay auxiliary
    catch ex => return { report with verdict := "rejected", detail := toString ex }
  let proof := { name := proofName, levelParams := [], type := statement.type, value }
  let heartbeats := (request.maxHeartbeats * 1000).toUSize
  let checked ← match
      kernelEnv.addDeclCore heartbeats 0 (.thmDecl proof) (cancelTk? := none) with
    | .ok checked => pure checked
    | .error .deterministicTimeout | .error .excessiveMemory
    | .error .deepRecursion | .error .interrupted => return { report with detail := "limit" }
    | .error ex =>
      let text ← (ex.toMessageData {}).toString
      return { report with
        verdict := "rejected"
        diagnostics := diagnostics.push { severity := "error", span := {}, text } }
  let some (.thmInfo theorem_) := checked.find? proofName |
    return { report with detail := "kernel" }
  unless theorem_.type == statement.type && theorem_.value == value do
    return { report with detail := "kernel" }

  let constants := auxiliary.toArray.foldl (init := statement.type.getUsedConstants ++
    value.getUsedConstants) fun all (_, info) => all ++ info.getUsedConstantsAsSet.toArray
  let (some axiomLists, _) ← runCore s.env "" 0 (constants.mapM fun c => collectAxioms c) |
    return { report with detail := "axioms" }
  let axioms := axiomLists.flatten.foldl (·.insert ·) ({} : NameSet)
  let axioms := axioms.toArray.map (·.toString)
  let report := { report with axioms }
  if axioms.contains (``sorryAx).toString then
    return { report with verdict := "incomplete" }
  let disallowedAxioms := axioms.filter (!request.permittedAxioms.contains ·)
  unless disallowedAxioms.isEmpty do
    return { report with verdict := "axioms", disallowedAxioms }

  let mut method := request.forbiddenConstants.filter fun c => constants.contains c.toName
  if !request.allowTactics && usedTactics s.infoState then
    method := method.push "tactic"
  unless method.isEmpty do
    return { report with verdict := "method", method }
  return { report with verdict := "accepted" }

/-- `check` between JSON texts. An exception is an answer too: nothing was decided. -/
@[export judge_check_json]
def checkJson (env : Environment) (request : String) : IO String := do
  let report ← try
      match Json.parse request >>= fromJson? (α := Request) with
      | .ok request => check env request
      | .error e => pure { verdict := "indeterminate", detail := s!"bad request: {e}" }
    catch e => pure { verdict := "indeterminate", detail := toString e }
  return (toJson report).compress

end Judge
