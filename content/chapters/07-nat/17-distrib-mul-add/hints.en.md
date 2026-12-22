Start with `by induction k with`.

---

In the successor case use `Nat.add_succ`, `Nat.mul_succ` twice, the hypothesis, and associativity.

---

```lean
by induction k with
  | zero => rfl
  | succ k ih => rw [Nat.add_succ, Nat.mul_succ, Nat.mul_succ, ih, Nat.add_assoc]
```
