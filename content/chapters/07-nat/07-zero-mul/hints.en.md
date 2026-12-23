Use `by induction n with` to place a zero case and a successor case.

---

In the successor case `0 * succ k` is definitionally `0 * k`, so the hypothesis applies directly.

---

```lean
by induction n with
  | zero => rfl
  | succ k ih => exact ih
```
