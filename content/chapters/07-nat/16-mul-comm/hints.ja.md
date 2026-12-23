`by induction m with` で始めます。

---

後者では `Nat.mul_succ`、`Nat.succ_mul`、帰納仮定、加算の交換律を使います。

---

```lean
by induction m with
  | zero => exact (Nat.mul_zero n).trans (Nat.zero_mul n).symm
  | succ k ih => rw [Nat.mul_succ, Nat.succ_mul, ih, Nat.add_comm]
```
