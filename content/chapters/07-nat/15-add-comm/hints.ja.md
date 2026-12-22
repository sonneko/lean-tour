`by induction m with` で始めます。

---

後者では両辺に `Nat.succ` を付けて帰納仮定を使います。

---

```lean
by induction m with
  | zero => exact (Nat.add_zero n).trans (Nat.zero_add n).symm
  | succ k ih => rw [Nat.add_succ, Nat.succ_add, ih]
```
