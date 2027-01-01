`h : ∀ a, g (f a) = a` says `g` is a **left inverse** of `f`: go out with `f`, come back with `g`, and you are where you started. A left inverse makes `f` injective.

Show `a = b` from `f a = f b`. Apply `g` to both sides to get `g (f a) = g (f b)`, then use `h` to return: `a = b`. Applying a function to both sides of an equation is `congrArg`.
