Induct on k with `induction k with`. On the left `n * (m + (k+1))` and on the right `n*m + n*(k+1)`: both “gain one”.

---

Zero case: both sides are `n * m`, so `rfl`. Successor case: open both sides with `Nat.add_succ` and `Nat.mul_succ`, then apply `ih`.

---

`rw [Nat.add_succ, Nat.mul_succ, Nat.mul_succ, ih, Nat.add_assoc]`.
