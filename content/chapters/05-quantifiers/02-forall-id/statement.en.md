`∀ x, P x → P x` says that for every x, a proof of P x can be turned into a proof of P x — trivially true.

A proof of a universal statement is a function, so receive x with `fun x => …`. Then write the proof of `P x → P x`: a function taking a proof of P x and returning it. Two arguments in a row.
