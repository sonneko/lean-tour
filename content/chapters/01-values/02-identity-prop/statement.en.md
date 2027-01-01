`P → P` reads "if P then P". Chapter 2 is about that symbol; for now, notice it has the shape of a function. A proof is a function taking a proof of P and returning a proof of P.

In Lean a function is written `fun h => …`, where `h` names the received proof of P. What must be returned is again a proof of P, so returning what you received is the proof.
