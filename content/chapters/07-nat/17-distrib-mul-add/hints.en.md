`induction k with`; zero case: both sides are `n * m`, so `rfl`.

---

Successor case: open both sides with `Nat.add_succ` and `Nat.mul_succ`.

---

`rw [Nat.add_succ, Nat.mul_succ, Nat.mul_succ, ih, Nat.add_assoc]`.
