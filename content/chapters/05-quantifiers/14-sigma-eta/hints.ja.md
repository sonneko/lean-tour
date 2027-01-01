`s` で場合分けします: `match s with | ⟨x, hx⟩ => …`。

---

その場合、`Sigma.mk s.1 s.2` は `⟨x, hx⟩` に計算されます。

---

`match s with | ⟨x, hx⟩ => rfl` です。
