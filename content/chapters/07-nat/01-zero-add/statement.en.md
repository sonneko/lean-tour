`0 + n = n` holds for every natural. With `n` a variable, `rfl` will not do.

Use `Nat.rec`: give the zero case and the successor case. The motive is `fun n => 0 + n = n`.
