Now comes data. `Bool` is the type with exactly two values, `true` and `false`; writing `b : Bool` means b is one of them.

To prove `b && true = b` for every `b`, split into the case `b = true` and the case `b = false`. In Lean that is `match b with`, filling the goal for each case. In both cases the two sides compute to the same value, so `rfl` closes them.
