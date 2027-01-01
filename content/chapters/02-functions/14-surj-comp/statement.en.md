`∀ y, ∃ x, f x = y` says `f` is **surjective**: every target is reached by some input.

To show the composite is surjective, take any target `z` and build the `x` that reaches it: `hg` gives the intermediate `y`, and `hf` gives `x` below it.

`match … with | ⟨y, hy⟩ => …` takes a pair (witness and its check) and names the parts `y` and `hy`.
