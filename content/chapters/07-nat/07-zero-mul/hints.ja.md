`by induction n with` で0の場合と後者の場合を置きます。

---

後者の場合、`0 * succ k` は `0 * k` と定義的に等しいので帰納仮定がそのまま使えます。

---

```lean
by induction n with
  | zero => rfl
  | succ k ih => exact ih
```
