Take the witness `x` and “R x y for all y” out of `h`.

---

For the received `y`, the same `x` is the witness.

---

`fun h y => match h with | ⟨x, hx⟩ => ⟨x, hx y⟩`.
