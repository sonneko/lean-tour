The same theorem with `by`. After `by` come **steps**, called tactics.

- `intro h` … when the goal is `A → B`, receive `h : A` and continue proving B (the expression's `fun h => …`)
- `cases h with | intro hp hq => …` … split the pair `h` into its components (the expression's `match`)
- `exact ⟨hq, hp⟩` … declare that this expression is the goal

The one-line expression appears here as separate steps.
