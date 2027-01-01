So far every proof was something we **constructed**. This chapter is about axioms: statements accepted without construction.

The excluded middle says that for every proposition P, either P or not P holds: `∀ P : Prop, P ∨ ¬P`. It is the justification for the case splits used freely at school, yet no construction of it exists.

Lean provides it as the axiom `Classical.em`. The problems in this chapter permit the classical axioms (such as `Classical.choice`), and the verdict lists the axioms a proof depends on.
