Read `P → Q → R` as “take a P, return a function that takes a Q and returns an R”. Here that function arrives as the argument `f`.

What you build takes `f`, then a Q, then a P, and returns an R: three arguments in that order, calling `f` at the end.
