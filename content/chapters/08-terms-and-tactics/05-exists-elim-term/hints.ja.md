`h` を分解すると証拠 `x` と証明 `hx` が得られます。

---

`f` に `x`、`hx` の順で渡します。

---

`fun h => match h with | ⟨x, hx⟩ => f x hx` です。
