`induction n with | zero => … | succ k ih => …`.

---

Zero case: `0 * 0 = 0` by definition, so `rfl`.

---

Successor case: `0 * succ k` is `0 * k + 0`, then `0 + 0` by `ih`, then `0` by definition: `exact ih`.
