`h.1` で場合分けし、`h.2` は両側で使います。

---

左だったら `.inl`、右だったら `.inr` です。

---

`fun h => match h.1 with | .inl hp => .inl ⟨hp, h.2⟩ | .inr hq => .inr ⟨hq, h.2⟩` です。
