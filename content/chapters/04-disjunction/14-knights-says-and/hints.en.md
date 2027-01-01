Assume A: `hA.mp ha` gives `B ∧ ¬A`, whose second half contradicts `ha`.

---

With `¬A`, a knight B would make A a knight via `hA.mpr`.

---

`let hna : ¬A := fun ha => (hA.mp ha).2 ha; ⟨hna, fun hb => hna (hA.mpr ⟨hb, hna⟩)⟩`.
