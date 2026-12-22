Prove `n * m = m * n` by induction on `m`.

In the successor case, unfold one step with `Nat.mul_succ` and `Nat.succ_mul`, then align the sides with the hypothesis and commutativity of addition.
