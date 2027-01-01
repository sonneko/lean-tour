A cycle of three. A says “B is a knave”, B says “C is a knave”, C says “A is a knave”.

`hA : A ↔ ¬B`, `hB : B ↔ ¬C`, `hC : C ↔ ¬A`. No assignment satisfies all three, so the goal is `False`. Assume one person at a time and pile up contradictions.

The proof is long; name intermediate results with `let` as you go.
