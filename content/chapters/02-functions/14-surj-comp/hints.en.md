First take apart `hg z`.

---

Then take apart `hf y` and apply `g` to both sides.

---

`fun z => match hg z with | ⟨y, hy⟩ => match hf y with | ⟨x, hx⟩ => ⟨x, (congrArg g hx).trans hy⟩`.
