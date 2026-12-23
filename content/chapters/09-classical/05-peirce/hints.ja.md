答えは `h` の関数です。`Classical.em P` で場合分けします。

---

¬P の場合は `fun hp => False.elim (hnp hp)` で `P → Q` を作ります。

---

`fun h => match Classical.em P with | .inl hp => hp | .inr hnp => h (fun hp => False.elim (hnp hp))` です。
