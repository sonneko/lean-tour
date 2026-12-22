Prove `n + m = m + n` by induction on `m`, the variable on the right.

Zero case: both sides become `n`. Successor case: use `Nat.add_succ` and `Nat.succ_add` to put a `Nat.succ` on each side, then the hypothesis.
