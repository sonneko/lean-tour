`¬¬P → P` is what **proof by contradiction** really is: “assuming not P leads to a contradiction, so P”. Using it makes some statements provable that otherwise are not.

Extracting `P` from `¬¬P` needs the excluded middle. Split with `Classical.em P`: if P, done; if not P, clash with `¬¬P`.
