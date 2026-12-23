`by induction n with` で始めます。0の場合と後者の場合が分かれます。

---

0の場合は `rfl`、後者は `ih` を `Nat.succ` で包みます。

---

```lean
by induction n with
  | zero => rfl
  | succ k ih => exact congrArg Nat.succ ih
```
