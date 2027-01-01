`n ^ m` recurses on the exponent: `n ^ 0 = 1` and `n ^ (m + 1) = n ^ m * n`.

This problem asks for exactly the second equation. The two sides are definitionally equal, so `by rfl` closes it.
