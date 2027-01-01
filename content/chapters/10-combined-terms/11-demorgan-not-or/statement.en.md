`¬(P ∨ Q)` and `¬P ∧ ¬Q` are equivalent: De Morgan's law, familiar from school algebra of logic.

Left to right: build `P ∨ Q` with `Or.inl` / `Or.inr` and contradict. Right to left: split the disjunction with `match` and apply the matching negation.
