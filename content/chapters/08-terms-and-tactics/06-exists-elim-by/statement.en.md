The same theorem with `by`. `cases h with | intro x hx => …` corresponds to the expression's `match h with | ⟨x, hx⟩ => …`.

`cases` splits on a value: it breaks pairs and existence proofs apart.
