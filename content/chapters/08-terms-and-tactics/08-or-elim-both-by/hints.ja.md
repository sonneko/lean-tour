`cases h with` で左右に分かれます。

---

左なら `exact f hp`、右なら `exact g hq`。

---

`by cases h with | inl hp => exact f hp | inr hq => exact g hq` です。
