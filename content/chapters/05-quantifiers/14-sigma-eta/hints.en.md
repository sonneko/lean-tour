Split on `s`: `match s with | ⟨x, hx⟩ => …`.

---

In that case `Sigma.mk s.1 s.2` computes to `⟨x, hx⟩`.

---

`match s with | ⟨x, hx⟩ => rfl`.
