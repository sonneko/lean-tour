`induction m with`; zero case: `(Nat.add_zero n).trans (Nat.zero_add n).symm`.

---

Successor case: rewrite with `rw [Nat.add_succ, Nat.succ_add, ih]`.

---

Those two lines close it.
