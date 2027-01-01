まず `¬A` を示します。A を仮定すると `hA.mp ha : ¬B`、`hB.mpr ha : B`。

---

`¬B` に `B` を渡すと矛盾。つまり「A を仮定すると矛盾」= `¬A`。

---

`let hna : ¬A := fun ha => (hA.mp ha) (hB.mpr ha); ⟨hna, fun hb => hna (hB.mp hb)⟩` です。
