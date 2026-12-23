Prove `n + m + k = n + (m + k)` by induction on `k`, now written `induction k` with the goals in view.

Zero case: both sides compute to `n + m`. Successor case: both sides gain one `Nat.succ`, so wrap the hypothesis in `Nat.succ`.
