Split on `h.1`; use `h.2` on both sides.

---

Left becomes `.inl`, right becomes `.inr`.

---

`fun h => match h.1 with | .inl hp => .inl ⟨hp, h.2⟩ | .inr hq => .inr ⟨hq, h.2⟩`.
