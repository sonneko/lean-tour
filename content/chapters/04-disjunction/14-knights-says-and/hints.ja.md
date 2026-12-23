`hA.mp ha` の後半を使います。

---

`¬A` が分かれば、`B` なら発言が真になって A が騎士になるはずです。

---

`let hna : ¬A := fun ha => (hA.mp ha).2 ha; ⟨hna, fun hb => hna (hA.mpr ⟨hb, hna⟩)⟩` です。
