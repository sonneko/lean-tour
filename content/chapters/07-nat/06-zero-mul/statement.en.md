Unlike multiplying on the right, `0 * n = 0` is not `rfl` — `n` is a variable.

Prove it with `Nat.rec`; the motive is `fun n => 0 * n = 0`.
