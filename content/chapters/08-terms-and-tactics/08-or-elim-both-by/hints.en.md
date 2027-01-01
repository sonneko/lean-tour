`cases h with` splits into left and right.

---

Left: `exact f hp`; right: `exact g hq`.

---

`by cases h with | inl hp => exact f hp | inr hq => exact g hq`.
