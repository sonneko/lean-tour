Start with `by induction n with`. The zero case and the successor case split apart.

---

Zero case: `rfl`; successor case: wrap `ih` in `Nat.succ`.

---

```lean
by induction n with
  | zero => rfl
  | succ k ih => exact congrArg Nat.succ ih
```
