`0 * n = 0` is in the same position as `0 + n = n`: multiplication recurses on its second argument, so an unknown n blocks computation.

Prove it by induction. In the successor case `0 * (k+1)` becomes `0 * k + 0`, and the induction hypothesis `0 * k = 0` plus `0 + 0 = 0` brings back 0.
