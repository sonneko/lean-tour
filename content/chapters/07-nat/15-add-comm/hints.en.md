Induct on m with `induction m with`. The zero case joins `n + 0 = n` and `0 + n = n` with `.trans`.

---

The successor case opens `n + (k+1)` with `Nat.add_succ` and `(k+1) + n` with `Nat.succ_add`, then applies the induction hypothesis `ih`. List the lemmas in `rw [ … ]`.

---

`by induction m with | zero => exact (Nat.add_zero n).trans (Nat.zero_add n).symm | succ k ih => rw [Nat.add_succ, Nat.succ_add, ih]`.
