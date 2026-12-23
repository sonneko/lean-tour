The same `0 + n = n` as the previous problem, now in a `by` block. `induction n` is the tactic form of `Nat.rec`: the zero case and the successor case appear as goals in turn.

In the successor case the induction hypothesis is `ih : 0 + k = k`. Wrapping it in `Nat.succ` gives `0 + succ k = succ k`. The term version is accepted too, but first write it by watching the goals.
