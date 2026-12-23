The answer is a function using `match`.

---

From `⟨x, hx⟩` build `⟨x, f x hx⟩`.

---

`fun h => match h with | ⟨x, hx⟩ => ⟨x, f x hx⟩`.
