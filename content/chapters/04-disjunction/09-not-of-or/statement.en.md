From `¬(P ∨ Q)` get `¬P`: a strong negation implies the weaker statement.

`¬P` is a function taking a proof of P to a contradiction. Given `hp : P`, `Or.inl hp` is a proof of `P ∨ Q`, which clashes with `h`.
