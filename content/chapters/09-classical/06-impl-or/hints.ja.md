まず `Classical.em P`。P でない側は `Or.inl (fun hp => …)` で `P → Q` を作れます。

---

P の側は `Classical.em Q` で分けます。Q なら `P → Q`、Q でないなら `Q → P`。

---

`match Classical.em P with | .inr hnp => Or.inl (fun hp => False.elim (hnp hp)) | .inl hp => match Classical.em Q with | .inl hq => Or.inl (fun _ => hq) | .inr _ => Or.inr (fun _ => hp)` です。
