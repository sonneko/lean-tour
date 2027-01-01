`h.1 : P` is shared; split on `h.2 : Q ∨ R`.

---

`Q` gives `Or.inl ⟨h.1, hq⟩`; `R` gives `Or.inr ⟨h.1, hr⟩`.

---

`match h.2 with | .inl hq => Or.inl ⟨h.1, hq⟩ | .inr hr => Or.inr ⟨h.1, hr⟩`.
