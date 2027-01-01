Left to right: `⟨fun hp => h (Or.inl hp), fun hq => h (Or.inr hq)⟩`.

---

Right to left: `match hor with | .inl hp => h.1 hp | .inr hq => h.2 hq`.

---

`⟨fun h => ⟨fun hp => h (Or.inl hp), fun hq => h (Or.inr hq)⟩, fun h hor => match hor with | .inl hp => h.1 hp | .inr hq => h.2 hq⟩`.
