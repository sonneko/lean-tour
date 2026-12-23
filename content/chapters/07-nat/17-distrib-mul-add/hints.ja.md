`by induction k with` で始めます。

---

後者では `Nat.add_succ`、`Nat.mul_succ`（2回）、帰納仮定、結合律を使います。

---

```lean
by induction k with
  | zero => rfl
  | succ k ih => rw [Nat.add_succ, Nat.mul_succ, Nat.mul_succ, ih, Nat.add_assoc]
```
