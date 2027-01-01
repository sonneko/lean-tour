`Classical.em P` で場合分けします。

---

P の場合: `hp`。P でない場合: `h` に `fun hp => False.elim (hnp hp)` を渡すと P が得られ、`hnp` と矛盾。

---

`fun h => match Classical.em P with | .inl hp => hp | .inr hnp => False.elim (hnp (h (fun hp => False.elim (hnp hp))))` です。
