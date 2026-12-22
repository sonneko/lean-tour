`by induction n with` で始めます。

---

後者の場合は `congrArg (· + 1) ih` です。

---

```lean
by induction n with
  | zero => rfl
  | succ k ih => exact congrArg (· + 1) ih
```
