Start with `by induction k with` (`n` and `m` stay fixed).

---

The successor case is `congrArg Nat.succ ih`.

---

```lean
by induction k with
  | zero => rfl
  | succ k ih => exact congrArg Nat.succ ih
```
