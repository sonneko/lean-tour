Destructure `h` into the witness `x` and the proof `hx`.

---

Use the same `x` as witness and `f x hx : Q x` as the proof.

---

`fun h => match h with | ⟨x, hx⟩ => ⟨x, f x hx⟩`.
