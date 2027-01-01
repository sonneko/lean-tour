Left to right: split with `Classical.em P`; P gives `Or.inr (h hp)`, not-P gives `Or.inl hnp`.

---

Right to left: `¬P` makes the premise false, `Q` gives it directly.

---

`⟨fun h => match Classical.em P with | .inl hp => Or.inr (h hp) | .inr hnp => Or.inl hnp, fun h => match h with | .inl hnp => fun hp => False.elim (hnp hp) | .inr hq => fun _ => hq⟩`.
