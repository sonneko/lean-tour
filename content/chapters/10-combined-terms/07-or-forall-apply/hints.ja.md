`fun h x => …` で場合分けの材料 `h` と、対象の `x` を受け取ります。

---

左なら `hf x` を `Or.inl`、右なら `hg x` を `Or.inr`。

---

`fun h x => match h with | .inl hf => .inl (hf x) | .inr hg => .inr (hg x)` です。
