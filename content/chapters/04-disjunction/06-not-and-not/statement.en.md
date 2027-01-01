`¬(P ∧ ¬P)` says P and “not P” cannot both hold: a negation of a contradictory claim.

Since `¬X` is `X → False`, write a function taking a proof of `P ∧ ¬P` to a contradiction. `h.2 : ¬P` turns a proof of P into contradiction, so `h.2 h.1` is that contradiction.
