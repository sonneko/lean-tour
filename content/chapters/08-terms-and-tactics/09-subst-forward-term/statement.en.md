The next problem states the same theorem; here it is written as a term. Put side by side, the two show where a term and a tactic correspond.

From `h : n = m` and `hn : P n`, build `P m`. Since `n` and `m` are equal, the proof can be transported.

`h ▸ hn` transports the proof `hn` along the equality `h`, from `P n` to `P m`.
