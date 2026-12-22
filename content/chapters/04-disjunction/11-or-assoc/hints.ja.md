外側の左・右でまず分かれます。

---

左の中も左・右に分かれます。

---

`fun h => match h with | .inl (.inl hp) => .inl hp | .inl (.inr hq) => .inr (.inl hq) | .inr hr => .inr (.inr hr)` です。
