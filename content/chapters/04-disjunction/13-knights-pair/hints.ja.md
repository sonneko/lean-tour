まず `¬A` を示します。`A` と仮定すると `hA` から `¬B` が得られます。

---

`hB` から `B` も得られるので矛盾します。`¬B` は `¬A` から従います。

---

`let hna : ¬A := fun ha => (hA.mp ha) (hB.mpr ha); ⟨hna, fun hb => hna (hB.mp hb)⟩` です。
