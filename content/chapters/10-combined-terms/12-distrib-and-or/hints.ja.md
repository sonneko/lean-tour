`h.1 : P` は共通、`h.2 : Q ∨ R` で場合分けします。

---

`Q` なら `Or.inl ⟨h.1, hq⟩`、`R` なら `Or.inr ⟨h.1, hr⟩`。

---

`match h.2 with | .inl hq => Or.inl ⟨h.1, hq⟩ | .inr hr => Or.inr ⟨h.1, hr⟩` です。
