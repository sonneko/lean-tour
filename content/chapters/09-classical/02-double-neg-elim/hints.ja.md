`Classical.em P` で P と ¬P に場合分けします。

---

P の場合: そのまま `hp`。¬P の場合: `h : ¬¬P` に `hnp` を渡すと `False`、そこから何でも出せます。

---

`fun h => match Classical.em P with | .inl hp => hp | .inr hnp => False.elim (h hnp)` です。
