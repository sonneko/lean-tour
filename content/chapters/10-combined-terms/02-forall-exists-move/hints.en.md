The answer has the shape `fun h y => ...`.

---

Unpack `h` and build `⟨x, hx y⟩`.

---

`fun h y => match h with | ⟨x, hx⟩ => ⟨x, hx y⟩`.
