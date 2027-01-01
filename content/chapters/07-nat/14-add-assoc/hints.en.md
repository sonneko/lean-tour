Induct on k with `induction k with`.

---

Zero case: both sides are `n + m`, so `rfl`.

---

Successor case: `congrArg Nat.succ ih` matches the “add one” on both sides.
