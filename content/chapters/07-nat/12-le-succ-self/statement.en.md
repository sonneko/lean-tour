`n ≤ Nat.succ n`, proved with `omega`. `omega` solves goals of linear arithmetic over the naturals.

The proof `omega` builds depends on two axioms, `propext` and `Quot.sound`. The `omega` problems in this chapter permit exactly those two (they also show up in the verdict as dependencies). If you would rather add no axiom, the term `Nat.le_succ n` is also available.
