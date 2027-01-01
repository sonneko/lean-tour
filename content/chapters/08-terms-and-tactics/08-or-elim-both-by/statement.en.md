The same theorem with `by`. `cases h with | inl hp => … | inr hq => …` is the case split corresponding to `match h with | .inl hp => … | .inr hq => …`.

`inl` / `inr` name the left and right cases.
