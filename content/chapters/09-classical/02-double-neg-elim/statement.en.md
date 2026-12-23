Prove `¬¬P → P`. Constructively this is impossible, but the excluded middle allows it.

Split with `Classical.em P`: if P holds, return it; if ¬P holds, derive a contradiction with `h`.
