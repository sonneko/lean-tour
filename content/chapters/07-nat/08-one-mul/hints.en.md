Start with `by induction n with`.

---

The successor case is `congrArg (· + 1) ih`.

---

```lean
by induction n with
  | zero => rfl
  | succ k ih => exact congrArg (· + 1) ih
```
