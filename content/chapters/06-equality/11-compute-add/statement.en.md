Prove `2 + 3 = 5`. Both sides compute to the same value for the kernel.

Addition recurses on its second argument, so `2 + 3` steps through `succ (2 + 2)`, `succ (succ (2 + 1))` and ends at `5`.
