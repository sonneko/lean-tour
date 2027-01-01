`induction m with`; zero case: `(Nat.mul_zero n).trans (Nat.zero_mul n).symm`.

---

Successor case: rewrite with `Nat.mul_succ`, `Nat.succ_mul`, `ih`, then `Nat.add_comm`.

---

`rw [Nat.mul_succ, Nat.succ_mul, ih, Nat.add_comm]`.
