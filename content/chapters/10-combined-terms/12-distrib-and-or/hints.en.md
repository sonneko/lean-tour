Case-split on `h.2`.

---

`h.1` works on both sides.

---

`match h.2 with | .inl hb => Or.inl ⟨h.1, hb⟩ | .inr hc => Or.inr ⟨h.1, hc⟩`.
