Split on `h.1`; `h.2` is the proof of R and is usable in both cases.

---

Left: `⟨hp, h.2⟩` on the left; right: `⟨hq, h.2⟩` on the right.

---

`fun h => match h.1 with | .inl hp => .inl ⟨hp, h.2⟩ | .inr hq => .inr ⟨hq, h.2⟩`.
