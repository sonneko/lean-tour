`propext` は `(a ↔ b) → a = b` という公理です。

---

同値 `(P ↔ P) ↔ True` を作ります。

---

`propext ⟨fun _ => True.intro, fun _ => ⟨id, id⟩⟩` です。
