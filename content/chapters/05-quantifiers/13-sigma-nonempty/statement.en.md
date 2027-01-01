Another form of existence. `∃ x, P x` is existence as a proposition; to carry the actual value around, use `Sigma P`: a pair of a number `n` and a value `P n` depending on it.

`Nonempty (Sigma P)` says an element of `Sigma P` exists. From `k : Nat` and `hk : P k`, build the actual pair `Sigma.mk k hk`.
