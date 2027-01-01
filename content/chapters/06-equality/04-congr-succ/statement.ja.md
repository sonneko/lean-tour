`n = m` から `n + 1 = m + 1`（Lean では `Nat.succ n = Nat.succ m`）を導きます。「等しいものに同じ操作をしても等しい」。

等号の両辺に同じ関数を適用する操作は `congrArg`（congruence of argument）です。
