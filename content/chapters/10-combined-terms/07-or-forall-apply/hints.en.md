Receive with `fun h x => …`: the disjunction and the element.

---

Left gives `Or.inl (hf x)`, right gives `Or.inr (hg x)`.

---

`fun h x => match h with | .inl hf => .inl (hf x) | .inr hg => .inr (hg x)`.
