Destructure `h : ∃ x, P x` into the witness and its proof.

---

Give `f` the witness `x` and the proof `hx`, in that order.

---

`fun h => match h with | ⟨x, hx⟩ => f x hx`.
