`n + 0 = n` closes definitionally by `rfl`. Here we also meet automation: `simp` closes it using the rule `Nat.add_zero`.

Note that the proof produced by `simp` depends on the `propext` axiom (see the axioms in the verdict). The term `rfl` is accepted too.
