Start with `by induction m with`.

---

In the successor case use `Nat.mul_succ`, `Nat.succ_mul`, the hypothesis, and commutativity of addition.

---

```lean
by induction m with
  | zero => exact (Nat.mul_zero n).trans (Nat.zero_mul n).symm
  | succ k ih => rw [Nat.mul_succ, Nat.succ_mul, ih, Nat.add_comm]
```
