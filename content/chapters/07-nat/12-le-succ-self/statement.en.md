Prove `n ≤ Nat.succ n` with `omega`, which solves goals of linear arithmetic over Nat.

Note that the proof it produces depends on `propext` and `Quot.sound`. The term `Nat.le_succ n` is accepted too.
