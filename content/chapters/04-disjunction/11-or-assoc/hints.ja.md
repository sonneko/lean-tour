まず外側で分け、左の場合をもう一度分けます。合計3通り。

---

P なら左の左、Q なら右の左、R なら右の右。

---

`fun h => match h with | .inl (.inl hp) => .inl hp | .inl (.inr hq) => .inr (.inl hq) | .inr hr => .inr (.inr hr)` です。
