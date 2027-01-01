`h` を分解して証拠 `x` と `hx : P x` を取り出します。

---

`f x hx : Q x` がもう1つの成分。組は `⟨x, hx, f x hx⟩` の形（証拠と2つの性質）。

---

`fun h => match h with | ⟨x, hx⟩ => ⟨x, hx, f x hx⟩` です。
