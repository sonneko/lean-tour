`f : P → Q` is a proof of “P implies Q”: a function taking a proof of P and returning a proof of Q. `h : P` is a proof of P. Together they give a proof of Q.

No new function is needed: pass `h` to the function `f` you already have. Writing `f h` reads “pass `h` to `f`”.
