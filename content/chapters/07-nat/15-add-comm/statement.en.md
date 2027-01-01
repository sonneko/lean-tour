`n + m = m + n`: commutativity. Obvious at school, but from the definition it needs induction plus what we already proved about associativity.

Induct on `m`. The zero case combines `n + 0 = n` with `0 + n = n`; the successor case rewrites with the lemmas `Nat.add_succ` and `Nat.succ_add` before using the induction hypothesis. `rw [ … ]` rewrites with the given equations.
