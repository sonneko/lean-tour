答えは関数で、`match` を使います。

---

`⟨x, hpx, hqx⟩` から両方を作ります。

---

`fun h => match h with | ⟨x, hpx, hqx⟩ => ⟨⟨x, hpx⟩, ⟨x, hqx⟩⟩` です。
