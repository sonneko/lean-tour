The same theorem with `by`. An expression used a function; with `by` it is just a row of `intro`s.

`by intro h y x; exact h x y` reads “receive h, y, x, then present `h x y` as the goal”. `;` separates steps.
