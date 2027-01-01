Prove `2 + 3 = 5`. Addition recurses on its second argument, so `2 + 3` steps through `succ (2 + 2)`, `succ (succ (2 + 1))` and ends at `5`.

Lean performs the computation, so it is enough that both sides become the same value.
