Start with `by induction m with`.

---

In the successor case put `Nat.succ` on both sides and use the hypothesis.

---

```lean
by induction m with
  | zero => exact (Nat.add_zero n).trans (Nat.zero_add n).symm
  | succ k ih => rw [Nat.add_succ, Nat.succ_add, ih]
```
