答えは `fun h x => ...` の形です。

---

左の場合は `.inl (hf x)`、右の場合は `.inr (hg x)` です。

---

`fun h x => match h with | .inl hf => .inl (hf x) | .inr hg => .inr (hg x)` です。
