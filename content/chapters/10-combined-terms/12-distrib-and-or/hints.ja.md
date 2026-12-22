`h.2` で場合分けします。

---

`h.1` は両側で使えます。

---

`match h.2 with | .inl hb => Or.inl ⟨h.1, hb⟩ | .inr hc => Or.inr ⟨h.1, hc⟩` です。
