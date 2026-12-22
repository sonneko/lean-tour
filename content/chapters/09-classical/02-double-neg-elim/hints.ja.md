答えは `h` の関数です。`Classical.em P` で場合分けします。

---

¬P の場合は `False.elim (h hnp)` です。

---

`fun h => match Classical.em P with | .inl hp => hp | .inr hnp => False.elim (h hnp)` です。
