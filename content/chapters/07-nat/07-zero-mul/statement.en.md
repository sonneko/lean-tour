`0 * n = 0` is not `rfl` — `n` is a variable. Split with `induction n`.

In the successor case `0 * succ k` is definitionally `0 * k`, so the induction hypothesis `ih` applies directly.
