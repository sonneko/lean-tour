`n + m + k = n + (m + k)` is associativity, used freely in school algebra but needing induction from the definition.

Induct on `k`. For `k = 0` both sides are `n + m` by definition; in the successor case both sides gain one, so `congrArg Nat.succ ih` suffices.
