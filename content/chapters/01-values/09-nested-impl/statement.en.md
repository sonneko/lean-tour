From `hpq : P → Q` and `hqr : Q → R`, build `P → R`: if P implies Q, and Q implies R, then P implies R.

After `fun hp => …` takes a proof of P, `hpq hp` gives a proof of Q, and handing that to `hqr` gives a proof of R. Writing `f x` means "pass `x` to the function `f`".
