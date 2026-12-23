Use the second half of `hA.mp ha`.

---

Once `¬A` is known, `B` would make the claim true and A a knight — contradiction.

---

`let hna : ¬A := fun ha => (hA.mp ha).2 ha; ⟨hna, fun hb => hna (hA.mpr ⟨hb, hna⟩)⟩`.
