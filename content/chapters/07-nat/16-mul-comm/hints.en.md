Induct on m with `induction m with`: the same skeleton as commutativity of addition.

---

The zero case joins `n * 0 = 0` and `0 * n = 0`. The successor case opens both sides with `Nat.mul_succ` and `Nat.succ_mul`, applies `ih`, then reorders with `Nat.add_comm`.

---

`by induction m with | zero => exact (Nat.mul_zero n).trans (Nat.zero_mul n).symm | succ k ih => rw [Nat.mul_succ, Nat.succ_mul, ih, Nat.add_comm]`.
