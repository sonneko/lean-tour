`¬(P ∨ Q)` and `¬P ∧ ¬Q` are equivalent: pushing a negation inside turns the disjunction into a conjunction.

Left to right, feed `Or.inl` / `Or.inr` to the hypothesis and get a contradiction; right to left, take the disjunction apart with `match`.
