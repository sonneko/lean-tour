First show `¬A`. Assume `A`; then `hA` gives `¬B`.

---

`hB` also gives `B`, a contradiction. Then `¬B` follows from `¬A`.

---

`let hna : ¬A := fun ha => (hA.mp ha) (hB.mpr ha); ⟨hna, fun hb => hna (hB.mp hb)⟩`.
