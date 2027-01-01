`h` から証拠 `x` と、`P x` と `Q x` の証明を取り出します。

---

同じ `x` を使って2つの存在を別々に作ります。

---

`fun h => match h with | ⟨x, hpx, hqx⟩ => ⟨⟨x, hpx⟩, ⟨x, hqx⟩⟩` です。
