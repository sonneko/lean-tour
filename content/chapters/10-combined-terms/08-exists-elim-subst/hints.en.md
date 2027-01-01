From `h` take `x`, `hx : P x` and `hxa : x = a`.

---

`hxa` rewrites the type of `hx` to `P a`.

---

`fun h => match h with | ⟨x, hx, hxa⟩ => hxa ▸ hx`.
