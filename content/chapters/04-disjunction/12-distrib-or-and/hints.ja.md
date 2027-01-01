`h.1` で場合分けします。`h.2` は R の証明で、両方の場合で使えます。

---

左なら `⟨hp, h.2⟩` を左に、右なら `⟨hq, h.2⟩` を右に。

---

`fun h => match h.1 with | .inl hp => .inl ⟨hp, h.2⟩ | .inr hq => .inr ⟨hq, h.2⟩` です。
