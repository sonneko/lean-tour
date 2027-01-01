From `a = b` derive `b = a`: symmetry of equality. At school this is an obvious rewrite; in Lean it is a function producing the reverse equation.

The proof `h` carries `.symm`, so `h.symm` is the equation the other way round.
