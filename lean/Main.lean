/-
The judge as a native program: one JSON request per line in, one JSON report per line out.
CI checks the course with it. Comparing these verdicts with the WebAssembly build's is not
automated yet (REVIEW.md, P1-3).
-/
import Judge

def main (args : List String) : IO UInt32 := do
  let root : System.FilePath ← match args with
    | [root] => pure root
    | _ => pure ((← Lean.findSysroot) / "lib" / "lean")
  let env ← Judge.boot root.toString ""
  let stdin ← IO.getStdin
  let stdout ← IO.getStdout
  repeat
    let line ← stdin.getLine
    if line.isEmpty then break
    stdout.putStrLn (← Judge.checkJson env line)
    stdout.flush
  return 0
