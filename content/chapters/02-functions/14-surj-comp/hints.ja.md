まず `hg z` を分解します。

---

次に `hf y` を分解し、`g` を両辺に適用します。

---

`fun z => match hg z with | ⟨y, hy⟩ => match hf y with | ⟨x, hx⟩ => ⟨x, (congrArg g hx).trans hy⟩` です。
