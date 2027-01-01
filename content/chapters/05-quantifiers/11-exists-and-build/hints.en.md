Destructure `h` into the witness `x` and `hx : P x`.

---

`f x hx : Q x` is the other component, so the shape is `⟨x, hx, f x hx⟩`.

---

`fun h => match h with | ⟨x, hx⟩ => ⟨x, hx, f x hx⟩`.
