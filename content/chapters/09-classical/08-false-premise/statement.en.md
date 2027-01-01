Prove `(0 : Nat) = 1 → P`. The premise is impossible, so the implication is true (“false implies anything”).

The proof is a function: given a proof of `0 = 1`, produce P. `Nat.noConfusion h` extracts a value of any type from an impossible equation.
