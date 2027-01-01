Prove `1 * n = n` by induction. In the successor case `1 * (k+1)` is `1 * k + 1`, which the induction hypothesis turns into `k + 1`.

Since the operation “add 1” appears, apply it to both sides with `congrArg (· + 1)`.
