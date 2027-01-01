`P → Q → P` reads "if P, then if Q, then P": a function returning a function. It takes a proof of P and a proof of Q and returns a proof of P.

Two arguments are written side by side, `fun hp hq => …`. The proof of Q is not needed here, and an unused argument can be written `_` instead of being named.
