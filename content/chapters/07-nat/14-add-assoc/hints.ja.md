`by induction k with` で始めます（`n` と `m` は固定）。

---

後者の場合は `congrArg Nat.succ ih` です。

---

```lean
by induction k with
  | zero => rfl
  | succ k ih => exact congrArg Nat.succ ih
```
