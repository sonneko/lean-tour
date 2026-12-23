Prove `Nat.succ n = n + 1`. By definition `n + 1` is `Nat.succ (n + 0)`, which is `Nat.succ n`.

The kernel sees this computation directly; `rfl` suffices.
