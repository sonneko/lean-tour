まず `hg z` を分解して、`g y = z` となる `y` を手に入れます。

---

次に `hf y` を分解して `f x = y` を得ます。`g` を両辺に適用して `z` とつなぎます。

---

`match hg z with | ⟨y, hy⟩ => match hf y with | ⟨x, hx⟩ => ⟨x, (congrArg g hx).trans hy⟩` です。
