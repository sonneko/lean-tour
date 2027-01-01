Destructuring `h` gives the witness `x` and the proof `hx`.

---

Pass `x` and then `hx` to `f`.

---

`fun h => match h with | ⟨x, hx⟩ => f x hx`.
