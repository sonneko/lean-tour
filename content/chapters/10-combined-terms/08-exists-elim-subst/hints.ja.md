`h` から `x`、`hx : P x`、`hxa : x = a` を取り出します。

---

`hxa` で `hx` の型を `P a` に変えます。

---

`fun h => match h with | ⟨x, hx, hxa⟩ => hxa ▸ hx` です。
