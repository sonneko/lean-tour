Split with `induction n with`.

---

Zero case: `1 * 0 = 0` by definition, so `rfl`.

---

Successor case: `1 * succ k` is `1 * k + 1`, then `k + 1` by `ih`: `congrArg (· + 1) ih`.
