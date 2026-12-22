答えは関数で、`match` を使います。

---

`⟨x, hx⟩` から `⟨x, hx, f x hx⟩` を作ります。

---

`fun h => match h with | ⟨x, hx⟩ => ⟨x, hx, f x hx⟩` です。
