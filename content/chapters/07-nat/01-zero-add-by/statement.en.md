The naturals run `0`, `Nat.succ 0`, `Nat.succ (Nat.succ 0)`, … where `Nat.succ n` is “the next number after n”, i.e. n + 1.

Addition is defined by two equations: `n + 0 = n` and `n + (m+1) = (n + m) + 1` (recursion on the second argument). With that definition `0 + n` does not compute by itself: n is unknown.

So: induction. Starting with `by` lets you write **steps**; each step is called a **tactic**. Split with `induction n with` into the case n = 0 and the case n is a successor `succ k`. In the second case, the statement is assumed for `k` (the induction hypothesis, named `ih`).
