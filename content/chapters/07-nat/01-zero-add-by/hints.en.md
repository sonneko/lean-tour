Write `induction n with | zero => … | succ k ih => …`.

---

Zero case: `0 + 0 = 0` holds by definition, closed by `rfl`.

---

Successor case: use `ih : 0 + k = k` to show `0 + (k+1) = k+1`, i.e. `exact congrArg Nat.succ ih`.
