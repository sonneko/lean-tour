The answer is a function using `match`.

---

From `⟨x, hx⟩` build `⟨x, hx, f x hx⟩`.

---

`fun h => match h with | ⟨x, hx⟩ => ⟨x, hx, f x hx⟩`.
