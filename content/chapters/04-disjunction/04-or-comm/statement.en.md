From `P ∨ Q` build `Q ∨ P`. Since one of the two holds, split on which, and pick the opposite side in each case.

A case split is written `match h with | .inl hp => … | .inr hq => …`, where `.inl` / `.inr` mark the two cases.
