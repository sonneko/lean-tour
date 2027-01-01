まず `h` を分解して証拠 `x` と証明 `hx` を取り出します。

---

同じ `x` を証拠に、`f x hx : Q x` を証明にします。

---

`fun h => match h with | ⟨x, hx⟩ => ⟨x, f x hx⟩` です。
