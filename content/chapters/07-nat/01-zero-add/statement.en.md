This is the only problem in the chapter that writes `Nat.rec` out as a term. The next one rewrites the same theorem with `induction`, and the two are meant to be compared.

`0 + n = n` holds for every natural. With `n` a variable, `rfl` will not do.

Use `Nat.rec`: give the zero case and the successor case. The motive is `fun n => 0 + n = n`.
