The same theorem `0 + n = n`, now written as an **expression** instead of with `by`. Every Lean proof is an expression, so induction is also a single expression: a case split and a recursion folded together.

That expression is `Nat.rec`, laid out as `Nat.rec (motive := what to prove) base step target`. The `by induction` of the previous problem is this one expression.

Reading it is enough; the finished form is in the hints.
