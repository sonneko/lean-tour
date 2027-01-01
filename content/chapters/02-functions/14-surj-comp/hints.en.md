Unpack `hg z` to get `y` with `g y = z`.

---

Unpack `hf y` to get `x` with `f x = y`, then apply `g` to that equation to reach `z`.

---

`match hg z with | ⟨y, hy⟩ => match hf y with | ⟨x, hx⟩ => ⟨x, (congrArg g hx).trans hy⟩`.
