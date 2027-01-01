A problem about `HEq`, equality that compares values whose types may differ. `f : ∀ n, P n` returns values of **different types** for different n, so `f a` and `f b` look type-different even when `a = b`.

Use `h : a = b` to line the types up; then both sides are the same value at the same type, closed by `HEq.rfl`.
