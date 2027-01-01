From `(P ∨ Q) ∨ R` build `P ∨ (Q ∨ R)`. Split on which one holds — three cases — and match the nesting of the target.

`match h with | .inl (.inl hp) => …` is a two-level split: outer left, and then left again.
