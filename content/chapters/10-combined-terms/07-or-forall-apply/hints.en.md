The answer has the shape `fun h x => ...`.

---

Left case: `.inl (hf x)`; right case: `.inr (hg x)`.

---

`fun h x => match h with | .inl hf => .inl (hf x) | .inr hg => .inr (hg x)`.
