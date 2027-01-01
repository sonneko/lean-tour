When `a = b`, the values `f a` and `f b` need not even have the same type: `P a` and `P b` may differ. Use heterogeneous equality `HEq`, which compares values across types.

The answer is `h ▸ HEq.rfl`: transporting along `h` makes both sides the same value at the same type, which `HEq.rfl` proves.
