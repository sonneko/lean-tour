This is the term half of a paired exercise. The next problem rewrites the same theorem in a `by` block.

From `h : n = m` and `hn : P n`, build `P m`. Since `n` and `m` are equal, the proof can be transported.

`h ▸ hn` transports the proof `hn` along the equality `h`, from `P n` to `P m`.
