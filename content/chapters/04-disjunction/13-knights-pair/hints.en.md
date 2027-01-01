Show `¬A` first. Assume A: then `hA.mp ha : ¬B` and `hB.mpr ha : B`.

---

Apply `¬B` to `B` for a contradiction, so assuming A fails: `¬A`.

---

`let hna : ¬A := fun ha => (hA.mp ha) (hB.mpr ha); ⟨hna, fun hb => hna (hB.mp hb)⟩`.
