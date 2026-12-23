When `a = b`, the values `f a` and `f b` need not even have the same type: `P a` and `P b` may differ. Use heterogeneous equality `HEq`, which compares values across types.

Transporting along `h` lines the goal up with `HEq.rfl`.
