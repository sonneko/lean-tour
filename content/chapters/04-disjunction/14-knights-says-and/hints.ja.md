A を仮定すると `hA.mp ha` から `B ∧ ¬A` が出ます。その後半が `ha` と矛盾。

---

`¬A` が分かったので、B が騎士なら `hA.mpr` で A も騎士になってしまいます。

---

`let hna : ¬A := fun ha => (hA.mp ha).2 ha; ⟨hna, fun hb => hna (hA.mpr ⟨hb, hna⟩)⟩` です。
