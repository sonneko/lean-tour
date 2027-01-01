左から右: `Classical.em P` で分け、P なら `Or.inr (h hp)`、P でないなら `Or.inl hnp`。

---

右から左: `¬P` なら前提が偽、`Q` ならそのまま。

---

`⟨fun h => match Classical.em P with | .inl hp => Or.inr (h hp) | .inr hnp => Or.inl hnp, fun h => match h with | .inl hnp => fun hp => False.elim (hnp hp) | .inr hq => fun _ => hq⟩` です。
